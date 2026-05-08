import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
    ChangeDetectorRef,
    Component,
    Inject,
    OnInit,
    PLATFORM_ID,
    TemplateRef,
    ViewChild,
} from '@angular/core';
import {
    FormArray,
    FormBuilder,
    FormGroup,
    FormsModule,
    ReactiveFormsModule,
    Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import {
    MatDialog,
    MatDialogModule,
    MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import {
    ActivatedRoute,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
} from '@angular/router';
import { FileUploadModule } from '@iplab/ngx-file-upload';
import { NgxEditorModule, Editor, Toolbar } from 'ngx-editor';
import { ToastrService } from 'ngx-toastr';
import { HttpParams } from '@angular/common/http';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import { StudentService } from '../../../services/student.services';
import { CourseService } from '../../../services/course.service';
import { InvoiceService } from '../../../services/invoice.service';
import { IncentiveService } from '../../../services/incentive.service';
import { RecentActivityComponent } from '../../../pages/profile-page/user-profile/recent-activity/recent-activity.component';
import { AllProjectsComponent } from '../../../pages/profile-page/user-profile/all-projects/all-projects.component';
import { PRODUCT_OPTIONS } from '../../../shared/crm-field-options';

@Component({
    selector: 'app-profile02-student',
    standalone: true,
    imports: [
        MatCardModule,
        MatMenuModule,
        MatButtonModule,
        RouterLink,
        FormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatDatepickerModule,
        MatNativeDateModule,
        ReactiveFormsModule,
        FileUploadModule,
        NgxEditorModule,
        CommonModule,
        RouterLinkActive,
        RouterOutlet,
        AllProjectsComponent,
        RecentActivityComponent,
        MatTableModule,
        MatPaginatorModule,
        MatTooltipModule,
        MatDialogModule,
    ],
    templateUrl: './profile-student.component.html',
    styleUrls: ['./profile-student.component.scss'],
})
export class ProfileStudentComponent implements OnInit {
    editor!: Editor;
    editorContent: string = '';
    toolbar: Toolbar = [
        ['bold', 'italic'],
        ['underline', 'strike'],
        ['code', 'blockquote'],
        ['ordered_list', 'bullet_list'],
        [{ heading: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] }],
        ['link', 'image'],
        ['text_color', 'background_color'],
        ['align_left', 'align_center', 'align_right', 'align_justify'],
    ];

    isSubmitting = false;
    isLoading = false;
    studentId: any;
    student: any;
    user_type: any;
    users: any;
    productOptions = PRODUCT_OPTIONS;
    variantOptionsByItemIndex: any[][] = [];
    page: number = 1;
    pageSize: number = 20;
    totalRecords: number = 0;
    pdfHead: boolean = false;

    invoiceForm!: FormGroup;
    invoiceEditId: string | null = null;
    incentiveForm!: FormGroup;
    incentiveDialogRef!: MatDialogRef<any>;
    assignedOwners: any[] = [];
    invoices: InvoiceRow[] = [];
    displayedColumns: string[] = [
        'invoice_no',
        'service_name',
        'qty',
        'price',
        'tax',
        'item_total',
        'grand_total',
        'created_at',
        'action',
    ];
    dataSource = new MatTableDataSource<InvoiceRow>([]);

    @ViewChild(MatPaginator) paginator!: MatPaginator;
    @ViewChild('incentiveDialog') incentiveDialog!: TemplateRef<any>;

    constructor(
        @Inject(PLATFORM_ID) private platformId: Object,
        public themeService: CustomizerSettingsService,
        private fb: FormBuilder,
        private studentService: StudentService,
        private route: ActivatedRoute,
        private toastr: ToastrService,
        private courseService: CourseService,
        private invoiceService: InvoiceService,
        private incentiveService: IncentiveService,
        private dialog: MatDialog,
        private cdr: ChangeDetectorRef,
    ) {}

    ngOnInit(): void {
        this.initializeForm();

        if (isPlatformBrowser(this.platformId)) {
            this.editor = new Editor();
            this.user_type = localStorage.getItem('user_type');
        }

        this.route.queryParams.subscribe((params) => {
            this.studentId = params['student_id'] || null;

            if (this.studentId) {
                this.loadStudentData();
                this.getInvoiceList();
            }
        });
    }

    ngAfterViewInit() {
        this.paginator.page.subscribe((event) => {
            this.page = event.pageIndex + 1;
            this.pageSize = event.pageSize;
            this.getInvoiceList();
        });
    }

    ngOnDestroy(): void {
        if (isPlatformBrowser(this.platformId) && this.editor) {
            this.editor.destroy();
        }
    }

    get items(): FormArray {
        return this.invoiceForm.get('items') as FormArray;
    }

    private initializeForm(): void {
        this.invoiceForm = this.fb.group({
            items: this.fb.array([this.createInvoiceItemGroup()]),
        });
        this.variantOptionsByItemIndex = [[]];
        this.incentiveForm = this.fb.group({
            total_amount: [0, [Validators.required, Validators.min(0)]],
            items: this.fb.array([]),
        });
    }

    private createInvoiceItemGroup(item?: any): FormGroup {
        return this.fb.group({
            productCategory: [item?.productCategory || '', Validators.required],
            service_id: [item?.service_id || '', Validators.required],
            qty: [item?.qty || 1, [Validators.required, Validators.min(1)]],
            price: [item?.price || 0, [Validators.required, Validators.min(0)]],
            tax: [item?.tax || 0, [Validators.required, Validators.min(0)]],
            tax_rate: [item?.tax_rate || 0],
            total: [item?.total || 0, [Validators.required, Validators.min(0)]],
        });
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
            itemGroup.patchValue(
                {
                    price,
                    tax_rate: taxRate,
                },
                { emitEvent: false },
            );
            this.updateItemTotal(index);
        }
    }

    onItemValueChange(index: number): void {
        this.updateItemTotal(index);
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

    private loadStudentData(): void {
        if (!this.studentId) return;

        this.isLoading = true;
        this.studentService.getStudentById(this.studentId).subscribe({
            next: (response) => {
                if (response && response.success) {
                    const studentData = response.customer;
                    this.student = studentData;
                    this.editorContent = studentData.notes || '';
                    this.assignedOwners = this.extractAssignedOwners(studentData);
                    this.resetIncentiveForm();
                }
                this.isLoading = false;
            },
            error: (error) => {
                console.error('Error loading student:', error);
                this.isLoading = false;
            },
        });
    }

    onSubmitInvoice(): void {
        if (this.invoiceForm.invalid || !this.studentId) {
            this.invoiceForm.markAllAsTouched();
            return;
        }

        this.isSubmitting = true;

        const payload = {
            admin_id: Number(this.studentId),
            items: this.items.getRawValue().map((item: any) => ({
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
                    this.resetInvoiceForm();
                    this.getInvoiceList();
                    this.toastr.success(
                        response?.message ||
                            (this.invoiceEditId
                                ? 'Invoice updated successfully'
                                : 'Invoice created successfully'),
                        'Success',
                    );
                } else {
                    this.toastr.error(
                        response?.message || 'Failed to save invoice',
                        'Error',
                    );
                }
                this.isSubmitting = false;
            },
            error: (error) => {
                this.isSubmitting = false;
                this.toastr.error(
                    error?.error?.message || 'Something went wrong.',
                    'Error',
                );
                console.error('Invoice API error:', error);
            },
        });
    }

    get incentiveItems(): FormArray {
        return this.incentiveForm.get('items') as FormArray;
    }

    openIncentiveDialog(): void {
        this.resetIncentiveForm();
        this.incentiveDialogRef = this.dialog.open(this.incentiveDialog, {
            width: '900px',
            maxWidth: '95vw',
        });
    }

    closeIncentiveDialog(): void {
        if (this.incentiveDialogRef) {
            this.incentiveDialogRef.close();
        }
    }

    onIncentiveTotalAmountChange(): void {
        this.incentiveItems.controls.forEach((_, index) => {
            this.updateIncentiveAmount(index);
        });
    }

    onIncentivePercentageChange(index: number): void {
        this.updateIncentiveAmount(index);
    }

    private updateIncentiveAmount(index: number): void {
        const totalAmount = Number(
            this.incentiveForm.get('total_amount')?.value || 0,
        );
        const itemGroup = this.incentiveItems.at(index) as FormGroup;
        const percentage = Number(itemGroup.get('percentage')?.value || 0);
        const incentiveAmount = (totalAmount * percentage) / 100;

        itemGroup.patchValue(
            {
                incentive_amount: Number(incentiveAmount.toFixed(2)),
            },
            { emitEvent: false },
        );
    }

    submitIncentive(): void {
        if (this.incentiveForm.invalid) {
            this.incentiveForm.markAllAsTouched();
            return;
        }

        const payload = {
            customer_id: Number(this.student?.id || this.studentId || 0),
            total_amount: Number(
                this.incentiveForm.get('total_amount')?.value || 0,
            ),
            items: this.incentiveItems.getRawValue().map((item: any) => ({
                user_id: Number(item.user_id),
                percentage: Number(item.percentage || 0),
                incentive_amount: Number(item.incentive_amount || 0),
            })),
        };

        this.isSubmitting = true;
        this.incentiveService.createIncentive(payload).subscribe({
            next: (response) => {
                if (response?.success) {
                    this.toastr.success(
                        response?.message || 'Incentive created successfully',
                        'Success',
                    );
                    this.closeIncentiveDialog();
                    this.resetIncentiveForm();
                } else {
                    this.toastr.error(
                        response?.message || 'Failed to create incentive',
                        'Error',
                    );
                }
                this.isSubmitting = false;
            },
            error: (error) => {
                this.isSubmitting = false;
                this.toastr.error(
                    error?.error?.message || 'Something went wrong.',
                    'Error',
                );
                console.error('Incentive API error:', error);
            },
        });
    }

    editInvoice(invoice: InvoiceRow): void {
        this.invoiceEditId = invoice.id;
        this.invoiceForm.setControl(
            'items',
            this.fb.array(
                invoice.items.map((item) =>
                    this.createInvoiceItemGroup({
                        productCategory: item.productCategory,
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
        this.variantOptionsByItemIndex = invoice.items.map(() => []);
        invoice.items.forEach((_, index) => {
            this.loadVariantsForInvoiceItem(index, true);
        });
    }

    resetInvoiceForm(): void {
        this.invoiceEditId = null;
        this.invoiceForm.setControl(
            'items',
            this.fb.array([this.createInvoiceItemGroup()]),
        );
        this.variantOptionsByItemIndex = [[]];
    }

    getGrandTotal(): number {
        return this.items
            .getRawValue()
            .reduce(
                (sum: number, item: any) => sum + Number(item.total || 0),
                0,
            );
    }

    private loadVariantsForInvoiceItem(
        index: number,
        preserveSelection: boolean = false,
    ): void {
        const itemGroup = this.items.at(index) as FormGroup;
        const selectedProduct = itemGroup.get('productCategory')?.value;

        if (!selectedProduct) {
            this.variantOptionsByItemIndex[index] = [];
            if (!preserveSelection) {
                itemGroup.patchValue(
                    {
                        service_id: '',
                        price: 0,
                        tax: 0,
                        tax_rate: 0,
                        total: 0,
                    },
                    { emitEvent: false },
                );
            }
            return;
        }

        let params = new HttpParams();
        params = params.set('category', selectedProduct);

        this.courseService.getCourse(this.page, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.variantOptionsByItemIndex[index] =
                        response.data?.services || [];
                    if (!preserveSelection) {
                        itemGroup.patchValue(
                            {
                                service_id: '',
                                price: 0,
                                tax: 0,
                                tax_rate: 0,
                                total: 0,
                            },
                            { emitEvent: false },
                        );
                    }
                } else {
                    console.error('Failed to load courses:', response?.message);
                    this.variantOptionsByItemIndex[index] = [];
                }
            },
            error: (error) => {
                console.error('API error:', error);
                this.variantOptionsByItemIndex[index] = [];
            },
        });
    }

    private extractAssignedOwners(studentData: any): any[] {
        const owners = studentData?.contact_owner || studentData?.assign_to;
        if (Array.isArray(owners)) {
            return owners;
        }
        if (owners) {
            return [owners];
        }
        return [];
    }

    private resetIncentiveForm(): void {
        const items =
            this.assignedOwners.length > 0
                ? this.assignedOwners.map((owner: any) =>
                      this.fb.group({
                          user_id: [owner?.id || '', Validators.required],
                          user_name: [
                              owner?.name || owner?.user_name || 'N/A',
                          ],
                          percentage: [0, [Validators.required, Validators.min(0)]],
                          incentive_amount: [
                              0,
                              [Validators.required, Validators.min(0)],
                          ],
                      }),
                  )
                : [];

        this.incentiveForm = this.fb.group({
            total_amount: [0, [Validators.required, Validators.min(0)]],
            items: this.fb.array(items),
        });
    }

    private getInvoiceList(): void {
        if (!this.studentId) return;

        this.invoiceService
            .getInvoiceList(
                this.page,
                this.invoiceService.buildListParams({
                    admin_id: this.studentId,
                }),
            )
            .subscribe({
                next: (response) => {
                    if (response?.success) {
                        const invoices = response.data?.invoices || [];

                        this.invoices = invoices.flatMap((invoice: any) => {
                            const mappedItems = Array.isArray(invoice?.items)
                                ? invoice.items.map((item: any) => ({
                                      id: item.id,
                                      service_id:
                                          item?.service?.id ||
                                          item?.service_id,
                                      productCategory:
                                          item?.service?.category ||
                                          item?.category ||
                                          '',
                                      service_name:
                                          item?.service?.service_name || 'N/A',
                                      qty: Number(item.qty || 0),
                                      price: Number(item.price || 0),
                                      tax: Number(item.tax || 0),
                                      tax_rate: Number(item?.service?.tax || 0),
                                      total: Number(item.total || 0),
                                  }))
                                : [];

                            if (!mappedItems.length) {
                                return [
                                    {
                                        id: invoice.id,
                                        invoice_no: invoice.invoice_no || 'N/A',
                                        grand_total: Number(
                                            invoice.grand_total || 0,
                                        ),
                                        created_at: invoice.createdAt,
                                        admin_name:
                                            invoice?.admin?.name ||
                                            invoice?.admin?.user_name ||
                                            'N/A',
                                        service_name: 'N/A',
                                        qty: 0,
                                        price: 0,
                                        tax: 0,
                                        item_total: 0,
                                        items: [],
                                    },
                                ];
                            }

                            return mappedItems.map((item: any) => ({
                                id: invoice.id,
                                invoice_no: invoice.invoice_no || 'N/A',
                                grand_total: Number(invoice.grand_total || 0),
                                created_at: invoice.createdAt,
                                admin_name:
                                    invoice?.admin?.name ||
                                    invoice?.admin?.user_name ||
                                    'N/A',
                                service_name: item.service_name,
                                qty: item.qty,
                                price: item.price,
                                tax: item.tax,
                                item_total: item.total,
                                items: mappedItems,
                            }));
                        });

                        this.totalRecords = this.invoices.length;
                        this.dataSource.data = this.invoices;
                    } else {
                        console.error(
                            'Failed to load invoices:',
                            response?.message,
                        );
                    }
                },
                error: (error) => {
                    console.error('API error:', error);
                },
            });
    }

    downloadPdf() {
        this.pdfHead = true;
        this.cdr.detectChanges();

        setTimeout(() => {
            const element = document.getElementById('captureSection');
            if (!element) return;

            this.isLoading = true;

            const images = Array.from(element.querySelectorAll('img'));
            const allImagesLoaded = Promise.all(
                images.map((img) => {
                    if (img.complete) return Promise.resolve();
                    return new Promise((resolve) => {
                        img.onload = img.onerror = resolve;
                    });
                }),
            );

            allImagesLoaded.then(() => {
                html2canvas(element, {
                    scrollY: -window.scrollY,
                    useCORS: true,
                    scale: 2,
                })
                    .then((canvas) => {
                        const imgData = canvas.toDataURL('image/png');
                        const pdf = new jsPDF('p', 'mm', 'a4');
                        const pdfWidth = pdf.internal.pageSize.getWidth();
                        const pdfHeight =
                            (canvas.height * pdfWidth) / canvas.width;

                        if (pdfHeight > pdf.internal.pageSize.getHeight()) {
                            let heightLeft = pdfHeight;
                            let position = 0;

                            pdf.addImage(
                                imgData,
                                'PNG',
                                0,
                                position,
                                pdfWidth,
                                pdfHeight,
                            );
                            heightLeft -= pdf.internal.pageSize.getHeight();

                            while (heightLeft > 0) {
                                position = heightLeft - pdfHeight;
                                pdf.addPage();
                                pdf.addImage(
                                    imgData,
                                    'PNG',
                                    0,
                                    position,
                                    pdfWidth,
                                    pdfHeight,
                                );
                                heightLeft -= pdf.internal.pageSize.getHeight();
                            }
                        } else {
                            pdf.addImage(
                                imgData,
                                'PNG',
                                0,
                                0,
                                pdfWidth,
                                pdfHeight,
                            );
                        }

                        pdf.save(`${this.student?.firstName || 'student'}.pdf`);
                        this.isLoading = false;
                        this.pdfHead = false;
                    })
                    .catch(() => {
                        this.isLoading = false;
                        this.pdfHead = false;
                    });
            });
        }, 100);
    }
}

interface InvoiceItemRow {
    id?: any;
    service_id: any;
    productCategory?: string;
    service_name: string;
    qty: number;
    price: number;
    tax: number;
    tax_rate: number;
    total: number;
}

interface InvoiceRow {
    id: any;
    invoice_no: string;
    grand_total: number;
    created_at: any;
    admin_name: string;
    service_name: string;
    qty: number;
    price: number;
    tax: number;
    item_total: number;
    items: InvoiceItemRow[];
}
