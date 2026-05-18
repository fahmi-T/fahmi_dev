import { CommonModule } from '@angular/common';
import { HttpParams } from '@angular/common/http';
import { Component, OnInit, ViewChild } from '@angular/core';
import {
    FormArray,
    FormBuilder,
    FormGroup,
    FormsModule,
    NgModel,
    ReactiveFormsModule,
    Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { CourseService } from '../../../services/course.service';
import { InvoiceService } from '../../../services/invoice.service';
import { StudentService } from '../../../services/student.services';

@Component({
    selector: 'app-add-sales',
    standalone: true,
    imports: [
        CommonModule,
        MatCardModule,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        FormsModule,
        ReactiveFormsModule,
        RouterLink,
    ],
    templateUrl: './add-sales.component.html',
    styleUrls: ['./add-sales.component.scss'],
})
export class AddSalesComponent implements OnInit {
    invoiceForm!: FormGroup;
    invoiceEditId: string | null = null;
    selectedCustomerId: any = '';
    customers: any[] = [];
    selectedCustomerOption: any = null;
    customerSearch = '';
    masterProducts: any[] = [];
    variantOptionsByItemIndex: any[][] = [];
    isSubmittingSale = false;
    isSubmitAttempted = false;
    returnUrl = '/reports';
    @ViewChild('customerModel') customerModel?: NgModel;
    private readonly saleState: SalesRow | null;

    constructor(
        private fb: FormBuilder,
        private invoiceService: InvoiceService,
        private courseService: CourseService,
        private studentService: StudentService,
        private toastr: ToastrService,
        private router: Router,
        private route: ActivatedRoute,
    ) {
        this.saleState =
            (this.router.getCurrentNavigation()?.extras.state?.['sale'] as SalesRow) ||
            null;
    }

    ngOnInit(): void {
        this.initializeInvoiceForm();
        this.getCustomers();
        this.getMasterProducts();

        if (this.saleState?.id) {
            this.populateSaleForm(this.saleState);
        } else {
            this.applyCustomerFromQueryParams();
        }
    }

    get items(): FormArray {
        return this.invoiceForm.get('items') as FormArray;
    }

    searchCustomers(): void {
        this.getCustomers(this.customerSearch);
    }

    onCustomerChange(): void {
        if (!this.selectedCustomerId || this.invoiceEditId) {
            return;
        }

        this.loadCustomerItems(this.selectedCustomerId);
    }

    addInvoiceItem(): void {
        this.items.push(this.createInvoiceItemGroup());
        this.variantOptionsByItemIndex.push([]);
    }

    removeInvoiceItem(index: number): void {
        if (this.items.length === 1) {
            return;
        }

        this.items.removeAt(index);
        this.variantOptionsByItemIndex.splice(index, 1);
    }

    onProductChange(index: number): void {
        this.loadVariantsForInvoiceItem(index);
    }

    onServiceChange(index: number): void {
        const itemGroup = this.items.at(index) as FormGroup;
        const serviceId = itemGroup.get('service_id')?.value;
        const selectedCourse = (this.variantOptionsByItemIndex[index] || []).find(
            (course: any) => String(course.id) === String(serviceId),
        );

        if (selectedCourse) {
            const price = Number(selectedCourse.price || 0);
            const taxRate = Number(selectedCourse.tax || 0);
            itemGroup.patchValue({ price, tax_rate: taxRate }, { emitEvent: false });
            this.updateItemTotal(index);
        }
    }

    onItemValueChange(index: number): void {
        this.updateItemTotal(index);
    }

    getGrandTotal(): number {
        return this.items
            .getRawValue()
            .reduce((sum: number, item: any) => sum + Number(item.total || 0), 0);
    }

    onSubmitSale(): void {
        this.isSubmitAttempted = true;
        this.customerModel?.control.markAsTouched();

        if (this.invoiceForm.invalid || !this.selectedCustomerId) {
            this.invoiceForm.markAllAsTouched();
            this.toastr.error('Please fill all required fields.', 'Validation Error');
            return;
        }

        this.isSubmittingSale = true;
        const payload = {
            customer_id: Number(this.selectedCustomerId),
            items: this.items.getRawValue().map((item: any) => ({
                product_id: Number(item.product_id),
                service_id: Number(item.service_id),
                qty: Number(item.qty),
                price: Number(item.price),
                tax: Number(item.tax),
                total: Number(item.total),
            })),
        };

        const request$ = this.invoiceEditId
            ? this.invoiceService.updateInvoice(payload, this.invoiceEditId)
            : this.invoiceService.createInvoice(payload);

        request$.subscribe({
            next: (response) => {
                if (response?.success) {
                    this.toastr.success(
                        response?.message ||
                            (this.invoiceEditId
                                ? 'Sale updated successfully'
                                : 'Sale created successfully'),
                        'Success',
                    );
                    this.router.navigateByUrl(this.returnUrl || '/reports');
                } else {
                    this.toastr.error(response?.message || 'Failed to save sale', 'Error');
                }
                this.isSubmittingSale = false;
            },
            error: (error) => {
                this.isSubmittingSale = false;
                this.toastr.error(error?.error?.message || 'Something went wrong.', 'Error');
                console.error('Sales invoice API error:', error);
            },
        });
    }

    goBack(): void {
        this.router.navigateByUrl(this.returnUrl || '/reports');
    }

    private initializeInvoiceForm(): void {
        this.invoiceForm = this.fb.group({
            items: this.fb.array([this.createInvoiceItemGroup()]),
        });
        this.variantOptionsByItemIndex = [[]];
    }

    private createInvoiceItemGroup(item?: any): FormGroup {
        return this.fb.group({
            product_id: [item?.product_id || item?.productCategory || '', Validators.required],
            service_id: [item?.service_id || '', Validators.required],
            qty: [item?.qty || 1, [Validators.required, Validators.min(1)]],
            price: [item?.price || 0, [Validators.required, Validators.min(0)]],
            tax: [item?.tax || 0, [Validators.required, Validators.min(0)]],
            tax_rate: [item?.tax_rate || 0],
            total: [item?.total || 0, [Validators.required, Validators.min(0)]],
        });
    }

    private getMasterProducts(): void {
        const params = new HttpParams().set('status', 'true');

        this.courseService.getMasterProducts(1, params).subscribe({
            next: (response) => {
                this.masterProducts = response?.success
                    ? response.data?.master_products || []
                    : [];
            },
            error: () => {
                this.masterProducts = [];
            },
        });
    }

    private updateItemTotal(index: number): void {
        const itemGroup = this.items.at(index) as FormGroup;
        const qty = Number(itemGroup.get('qty')?.value || 0);
        const price = Number(itemGroup.get('price')?.value || 0);
        const taxRate = Number(itemGroup.get('tax_rate')?.value || 0);
        const subtotal = qty * price;
        const tax = this.roundMoney((subtotal * taxRate) / 100);
        const total = this.roundMoney(subtotal + tax);

        itemGroup.patchValue({ tax, total }, { emitEvent: false });
    }

    private roundMoney(value: number): number {
        return Number(value.toFixed(2));
    }

    private getCustomers(search?: string): void {
        let params = new HttpParams();
        if (search) {
            params = params.set('search', search);
        }

        this.studentService.getStudent(1, params).subscribe({
            next: (response) => {
                this.customers = response?.success ? response.data?.customer || [] : [];
                this.prependSelectedCustomerIfMissing();
            },
            error: () => {
                this.customers = [];
            },
        });
    }

    private applyCustomerFromQueryParams(): void {
        const customerId = this.route.snapshot.queryParamMap.get('customer_id');
        this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/reports';

        if (!customerId) {
            return;
        }

        this.selectedCustomerId = customerId;
        this.ensureSelectedCustomerLoaded(customerId);
        this.loadCustomerItems(customerId);
    }

    private ensureSelectedCustomerLoaded(customerId: any): void {
        this.studentService.getStudentById(customerId).subscribe({
            next: (response) => {
                const customer = response?.success ? response.customer : null;
                this.selectedCustomerOption = customer;
                if (
                    customer &&
                    !this.customers.some(
                        (item: any) => String(item.id) === String(customerId),
                    )
                ) {
                    this.customers = [customer, ...this.customers];
                }
            },
        });
    }

    private prependSelectedCustomerIfMissing(): void {
        if (!this.selectedCustomerOption) {
            return;
        }

        const exists = this.customers.some(
            (item: any) =>
                String(item.id) === String(this.selectedCustomerOption.id),
        );
        if (!exists) {
            this.customers = [this.selectedCustomerOption, ...this.customers];
        }
    }

    private loadCustomerItems(customerId: any): void {
        this.studentService.getStudentById(customerId).subscribe({
            next: (response) => {
                const customerItems = response?.success
                    ? response.customer?.items || []
                    : [];

                if (!customerItems.length) {
                    this.invoiceForm.setControl(
                        'items',
                        this.fb.array([this.createInvoiceItemGroup()]),
                    );
                    this.variantOptionsByItemIndex = [[]];
                    return;
                }

                const mappedItems = customerItems.map((item: any) => ({
                    product_id: item?.product?.id || item?.product_id || '',
                    service_id: item?.service?.id || item?.service_id || '',
                    qty: Number(item?.qty || 1),
                    price: Number(item?.price || item?.service?.price || 0),
                    tax: Number(item?.tax || 0),
                    tax_rate: Number(item?.service?.tax || 0),
                    total: Number(item?.total || 0),
                }));

                this.invoiceForm.setControl(
                    'items',
                    this.fb.array(
                        mappedItems.map((item: any) =>
                            this.createInvoiceItemGroup(item),
                        ),
                    ),
                );
                this.variantOptionsByItemIndex = mappedItems.map(() => []);
                mappedItems.forEach((_: any, index: number) =>
                    this.loadVariantsForInvoiceItem(index, true),
                );
            },
            error: (error) => {
                console.error('Customer items API error:', error);
                this.toastr.error('Failed to load customer items.', 'Error');
            },
        });
    }

    private loadVariantsForInvoiceItem(
        index: number,
        preserveSelection: boolean = false,
    ): void {
        const itemGroup = this.items.at(index) as FormGroup;
        const selectedProduct = itemGroup.get('product_id')?.value;

        if (!selectedProduct) {
            this.variantOptionsByItemIndex[index] = [];
            if (!preserveSelection) {
                itemGroup.patchValue(
                    { service_id: '', price: 0, tax: 0, tax_rate: 0, total: 0 },
                    { emitEvent: false },
                );
            }
            return;
        }

        this.courseService
            .getCourse(
                1,
                new HttpParams()
                    .set('product_id', selectedProduct)
                    .set('status', 'true'),
            )
            .subscribe({
                next: (response) => {
                    this.variantOptionsByItemIndex[index] = response?.success
                        ? response.data?.services || []
                        : [];
                    if (!preserveSelection) {
                        itemGroup.patchValue(
                            { service_id: '', price: 0, tax: 0, tax_rate: 0, total: 0 },
                            { emitEvent: false },
                        );
                    }
                },
                error: () => {
                    this.variantOptionsByItemIndex[index] = [];
                },
            });
    }

    private populateSaleForm(invoice: SalesRow): void {
        this.invoiceEditId = invoice.id;
        this.selectedCustomerId = invoice.customer_id || '';
        const items = invoice.items.length
            ? invoice.items
            : [
                  {
                      product_id: '',
                      service_id: '',
                      qty: 1,
                      price: 0,
                      tax: 0,
                      tax_rate: 0,
                      total: 0,
                  },
              ];

        this.invoiceForm.setControl(
            'items',
            this.fb.array(
                items.map((item) =>
                    this.createInvoiceItemGroup({
                        product_id: item.product_id || (item as any).productCategory,
                        service_id: item.service_id,
                        qty: item.qty,
                        price: item.price,
                        tax: item.tax,
                        tax_rate: item.tax_rate,
                        total: item.total,
                    }),
                ),
            ),
        );
        this.variantOptionsByItemIndex = items.map(() => []);
        items.forEach((_, index) => this.loadVariantsForInvoiceItem(index, true));
    }
}

interface SalesItemRow {
    id?: any;
    service_id: any;
    product_id?: any;
    productCategory?: string;
    service_name: string;
    qty: number;
    price: number;
    tax: number;
    tax_rate: number;
    total: number;
}

interface SalesRow {
    id: any;
    customer_id: any;
    customer_name: string;
    invoice_no: string;
    grand_total: number;
    created_at: any;
    service_name: string;
    qty: number;
    price: number;
    tax: number;
    item_total: number;
    items: SalesItemRow[];
}
