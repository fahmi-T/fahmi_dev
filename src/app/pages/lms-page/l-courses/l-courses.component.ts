import { Component, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpParams } from '@angular/common/http';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { SelectionModel } from '@angular/cdk/collections';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { ToastrService } from 'ngx-toastr';
import { CourseService } from '../../../services/course.service';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

@Component({
    selector: 'app-l-courses',
    imports: [
        RouterLink,
        MatCardModule,
        MatButtonModule,
        MatTabsModule,
        MatTooltipModule,
        MatPaginatorModule,
        MatTableModule,
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatDialogModule,
        // CLeadKanbanComponent,
    ],
    templateUrl: './l-courses.component.html',
    styleUrl: './l-courses.component.scss',
})
export class LCoursesComponent {
    ELEMENT_DATA: PeriodicElement[] = [];
    PRODUCT_DATA: MasterProductElement[] = [];

    page: number = 1;
    productPage: number = 1;
    leads: any;
    productForm!: FormGroup;
    productEditMode = false;
    productId: any = null;
    isProductSubmitting = false;
    productDialogRef!: MatDialogRef<any>;
    variantProductOptions: MasterProductElement[] = [];
    variantProductId = '';
    variantSearch = '';
    variantStatus = '';

    displayedColumns: string[] = [
        'product_code',
        'service_name',
        'product',
        'price',

        'tax',
        'description',

        'spec',
        // 'end_date',
        'status',
        'action',
    ];
    dataSource = new MatTableDataSource<PeriodicElement>(this.ELEMENT_DATA);
    productDisplayedColumns: string[] = [
        'name',
        'description',
        'status',
        'createdAt',
        'action',
    ];
    productDataSource = new MatTableDataSource<MasterProductElement>(this.PRODUCT_DATA);
    selection = new SelectionModel<PeriodicElement>(true, []);

    @ViewChild('variantPaginator') paginator!: MatPaginator;
    @ViewChild('productPaginator') productPaginator!: MatPaginator;
    @ViewChild('productDialog') productDialog!: TemplateRef<any>;

    ngAfterViewInit() {
        this.dataSource.paginator = this.paginator;
        this.productDataSource.paginator = this.productPaginator;
    }

    /** Whether the number of selected elements matches the total number of rows. */
    isAllSelected() {
        const numSelected = this.selection.selected.length;
        const numRows = this.dataSource.data.length;
        return numSelected === numRows;
    }

    /** Selects all rows if they are not all selected; otherwise clear selection. */
    toggleAllRows() {
        if (this.isAllSelected()) {
            this.selection.clear();
            return;
        }
        this.selection.select(...this.dataSource.data);
    }

    /** The label for the checkbox on the passed row */
    checkboxLabel(row?: PeriodicElement): string {
        if (!row) {
            return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
        }
        return `${this.selection.isSelected(row) ? 'deselect' : 'select'} row ${
            row.service_name + 1
        }`;
    }

    // Search Filter
    applyFilter(event: Event) {
        const filterValue = (event.target as HTMLInputElement).value;
        this.dataSource.filter = filterValue.trim().toLowerCase();
    }

    constructor(
        private courseService: CourseService,
        private toastr: ToastrService,
        private fb: FormBuilder,
        private dialog: MatDialog,
    ) {}

    ngOnInit(): void {
        this.initializeProductForm();
        this.getMasterProductList();
        this.getVariantProductOptions();
        this.getCourseList();
    }

    initializeProductForm(): void {
        this.productForm = this.fb.group({
            name: ['', Validators.required],
            description: [''],
            status: [true, Validators.required],
        });
    }

    applyProductFilter(event: Event): void {
        const search = (event.target as HTMLInputElement).value.trim();
        const params = search ? new HttpParams().set('search', search) : undefined;
        this.getMasterProductList(params);
    }

    private getMasterProductList(params?: HttpParams): void {
        this.courseService.getMasterProducts(this.productPage, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    const products = response.data?.master_products || [];

                    this.PRODUCT_DATA = products.map((product: any) => ({
                        id: product.id,
                        name: product.name || 'N/A',
                        description: product.description || 'N/A',
                        status: product.status,
                        createdAt: product.createdAt,
                        updatedAt: product.updatedAt,
                    }));

                    this.productDataSource.data = this.PRODUCT_DATA;
                } else {
                    console.error('Failed to load master products:', response?.message);
                }
            },
            error: (error) => {
                console.error('Master product API error:', error);
            },
        });
    }

    private getVariantProductOptions(): void {
        const params = new HttpParams().set('status', 'true');

        this.courseService.getMasterProducts(1, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.variantProductOptions = response.data?.master_products || [];
                } else {
                    console.error('Failed to load active master products:', response?.message);
                }
            },
            error: (error) => {
                console.error('Active master product API error:', error);
            },
        });
    }

    saveMasterProduct(): void {
        if (this.productForm.invalid) {
            this.productForm.markAllAsTouched();
            return;
        }

        this.isProductSubmitting = true;
        const payload = this.productForm.value;
        const request$ = this.productEditMode
            ? this.courseService.updateMasterProduct(payload, this.productId)
            : this.courseService.createMasterProduct(payload);

        request$.subscribe({
            next: (response) => {
                this.isProductSubmitting = false;

                if (response?.success) {
                    this.toastr.success(
                        response.message ||
                            `Product ${this.productEditMode ? 'updated' : 'created'} successfully`,
                        'Success'
                    );
                    this.resetProductForm();
                    this.productDialogRef?.close();
                    this.getMasterProductList();
                } else {
                    this.toastr.error(response?.message || 'Failed to save product.', 'Error');
                }
            },
            error: (error) => {
                this.isProductSubmitting = false;
                this.toastr.error(error?.error?.message || 'Something went wrong.', 'Error');
                console.error('Master product save error:', error);
            },
        });
    }

    editMasterProduct(product: MasterProductElement): void {
        this.productEditMode = true;
        this.productId = product.id;
        this.productForm.patchValue({
            name: product.name,
            description: product.description === 'N/A' ? '' : product.description,
            status: product.status,
        });
        this.openProductDialog();
    }

    resetProductForm(): void {
        this.productEditMode = false;
        this.productId = null;
        this.productForm.reset({
            name: '',
            description: '',
            status: true,
        });
    }

    openProductDialog(): void {
        if (!this.productEditMode) {
            this.resetProductForm();
        }

        this.productDialogRef = this.dialog.open(this.productDialog, {
            width: '90vw',
            maxWidth: '720px',
        });
    }

    closeProductDialog(): void {
        this.productDialogRef?.close();
        this.resetProductForm();
    }

    onVariantFilterChange(): void {
        this.getCourseList();
    }

    applyVariantSearch(event: Event): void {
        this.variantSearch = (event.target as HTMLInputElement).value.trim();
        this.getCourseList();
    }

    private getCourseList(): void {
        let params = new HttpParams();

        if (this.variantProductId) {
            params = params.set('product_id', this.variantProductId);
        }

        if (this.variantSearch) {
            params = params.set('search', this.variantSearch);
        }

        if (this.variantStatus !== '') {
            params = params.set('status', this.variantStatus);
        }

        this.courseService.getCourse(this.page, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    const leads = response.data?.services || [];

                    this.ELEMENT_DATA = leads.map((u: any) => ({
                        id: u.id,
                        service_name: u.service_name || 'N/A',

                        description: u.description || 'N/A',
                        price: u.price || 'N/A',
                        product_code: u.product_code || 'N/A',
                        tax: u.tax || 'N/A',
                        spec: u.spec || 'N/A',
                        status: u.status,

                        product: u.master_product?.name || 'N/A',

                        action: '', // we will handle icons directly in template
                    }));

                    this.dataSource.data = this.ELEMENT_DATA;
                } else {
                    // this.toastr.error('Failed to load Contact', 'Failed');
                    console.error('Failed to load courses:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }
}

export interface PeriodicElement {
    id?: any;
    service_name: string;
    description: any;
    price: string;
    product_code: any;
    tax: any;
    spec: any;
    product: string;
    status: any;
    action?: any;
}

export interface MasterProductElement {
    id?: any;
    name: string;
    description: string;
    status: boolean;
    createdAt?: string;
    updatedAt?: string;
    action?: any;
}
