import {
    AfterViewInit,
    Component,
    Injector,
    OnInit,
    TemplateRef,
    ViewChild,
} from '@angular/core';
import { CommonModule, formatDate } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
    FormArray,
    FormBuilder,
    FormGroup,
    FormsModule,
    ReactiveFormsModule,
    Validators,
} from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { HttpParams } from '@angular/common/http';
import { IncentiveService } from '../../services/incentive.service';
import { UsersService } from '../../services/users.service';
import { InvoiceService } from '../../services/invoice.service';
import { StudentService } from '../../services/student.services';
import { ToastrService } from 'ngx-toastr';

@Component({
    selector: 'app-reports',
    standalone: true,
    imports: [
        CommonModule,
        MatCardModule,
        RouterLink,
        FormsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatDatepickerModule,
        MatNativeDateModule,
        MatButtonModule,
        MatTableModule,
        MatPaginatorModule,
        MatTooltipModule,
        MatDialogModule,
    ],
    templateUrl: './reports.component.html',
    styleUrls: ['./reports.component.scss'],
})
export class ReportsComponent implements OnInit, AfterViewInit {
    filters = {
        from_date: null as Date | null,
        to_date: null as Date | null,
        campaign: '',
        lead_source: '',
        sales_person: '',
    };

    salesPeople = ['Reyaz', 'Aditi', 'Nikhil', 'Farah'];

    fromDate = '2026-03-01';
    toDate = '2026-03-31';
    salesPerson = 'Reyaz';

    summaryRows = [
        { metric: 'Total Leads', amount: 128 },
        { metric: 'Total Lead Value', amount: ' 3,45,000' },
        { metric: 'Total Business Value', amount: ' 1,95,000' },
        { metric: 'Total Expense', amount: ' 1,25,500' },
    ];

    detailRows = [
        {
            date: '2026-03-16',
            leadName: 'Anaz Mohammed',
            customer: 'DFBD Pvt Ltd',
            salesPerson: 'Reyaz',
            leadValue: ' 45,000',
            businessValue: ' 30,000',
            collectionAmount: ' 25,000',
            status: 'OPEN',
        },
        {
            date: '2026-03-14',
            leadName: 'Riya Sharma',
            customer: 'Nova Schools',
            salesPerson: 'Reyaz',
            leadValue: ' 60,000',
            businessValue: ' 40,000',
            collectionAmount: ' 35,000',
            status: 'IN_PROGRESS',
        },
        {
            date: '2026-03-12',
            leadName: 'Rahul Verma',
            customer: 'Bright Kids',
            salesPerson: 'Reyaz',
            leadValue: ' 25,000',
            businessValue: ' 18,000',
            collectionAmount: ' 12,500',
            status: 'CLOSED',
        },
    ];

    incentiveRows: any[] = [];
    incentiveSearch = '';
    incentiveUserId = '';
    incentiveFromDate: Date | null = null;
    incentiveToDate: Date | null = null;
    incentiveTotalRecords = 0;
    incentiveTotalAmount = 0;
    users: any[] = [];
    user_type: any;

    activeTab: 'incentives' | 'sales' = 'sales';
    selectedCustomerId = '';
    selectedSalesAssignedTo = '';
    salesFromDate: Date | null = null;
    salesToDate: Date | null = null;
    customers: any[] = [];
    customerSearch = '';
    salesPage = 1;
    salesPageSize = 20;
    salesTotalRecords = 0;
    salesTotalAmount = 0;
    salesRows: SalesRow[] = [];
    selectedIncentiveInvoice: SalesRow | null = null;
    isIncentiveEditMode = false;
    incentiveForm!: FormGroup;
    isSubmittingIncentive = false;
    assignedIncentiveUsers: any[] = [];
    isLoadingIncentiveUsers = false;
    salesDisplayedColumns: string[] = [
        'invoice_no',
        'customer_name',
        'contact_owner',
        'item_count',
        'grand_total',
        'created_at',
        'action',
    ];
    salesDataSource = new MatTableDataSource<SalesRow>([]);

    @ViewChild(MatPaginator) salesPaginator!: MatPaginator;
    @ViewChild('incentiveDialog') incentiveDialog!: TemplateRef<any>;

    private incentiveService!: IncentiveService;
    private usersService!: UsersService;
    private invoiceService!: InvoiceService;
    private studentService!: StudentService;
    private router!: Router;
    private route!: ActivatedRoute;
    private fb!: FormBuilder;
    private dialog!: MatDialog;
    private toastr!: ToastrService;
    private incentiveDialogRef?: MatDialogRef<any>;

    constructor(private injector: Injector) {}

    ngOnInit(): void {
        this.incentiveService = this.injector.get(IncentiveService);
        this.usersService = this.injector.get(UsersService);
        this.invoiceService = this.injector.get(InvoiceService);
        this.studentService = this.injector.get(StudentService);
        this.router = this.injector.get(Router);
        this.route = this.injector.get(ActivatedRoute);
        this.fb = this.injector.get(FormBuilder);
        this.dialog = this.injector.get(MatDialog);
        this.toastr = this.injector.get(ToastrService);
        this.user_type =
            typeof localStorage !== 'undefined'
                ? localStorage.getItem('user_type')
                : null;

        this.initializeIncentiveForm();
        this.syncReportsRoute();
        this.getUsers();
        this.getIncentives();
        this.getCustomers();
        this.getSalesList();
    }

    ngAfterViewInit(): void {
        this.salesPaginator?.page.subscribe((event) => {
            this.salesPage = event.pageIndex + 1;
            this.salesPageSize = event.pageSize;
            this.getSalesList();
        });
    }

    getIncentives(): void {
        const params = this.incentiveService.buildListParams({
            search: this.incentiveSearch,
            user_id: this.incentiveUserId,
            from_date: this.incentiveFromDate
                ? this.formatDateParam(this.incentiveFromDate)
                : '',
            to_date: this.incentiveToDate
                ? this.formatDateParam(this.incentiveToDate)
                : '',
        });

        this.incentiveService.getIncentiveList(1, params).subscribe({
            next: (response) => {
                if (response?.success) {
                    const incentives = response.data?.incentives || [];
                    this.incentiveTotalRecords =
                        response.data?.total || response.data?.count || incentives.length;
                    this.incentiveTotalAmount = Number(response.data?.total_amount || 0);
                    this.incentiveRows = incentives.flatMap((incentive: any) => {
                        const items = Array.isArray(incentive?.items)
                            ? incentive.items
                            : [];

                        return items.map((item: any) => ({
                            incentive_id: incentive.id,
                            total_amount: incentive.total_amount,
                            created_at: incentive.createdAt,
                            customer_name:
                                incentive?.customer?.firstName ||
                                incentive?.customer?.customer_name ||
                                incentive?.customer?.name ||
                                'N/A',
                            user_name:
                                item?.user?.name ||
                                item?.user?.user_name ||
                                'N/A',
                            percentage: item?.percentage || 0,
                            incentive_amount: item?.incentive_amount || 0,
                        }));
                    });
                } else {
                    this.incentiveRows = [];
                    this.incentiveTotalRecords = 0;
                    this.incentiveTotalAmount = 0;
                }
            },
            error: () => {
                this.incentiveRows = [];
                this.incentiveTotalRecords = 0;
                this.incentiveTotalAmount = 0;
            },
        });
    }

    getUsers(): void {
        this.usersService.getActiveUsers(1).subscribe({
            next: (response) => {
                if (response?.success) {
                    this.users = response.data?.users || [];
                } else {
                    this.users = [];
                }
            },
            error: () => {
                this.users = [];
            },
        });
    }

    onIncentiveSearch(): void {
        this.getIncentives();
    }

    onIncentiveUserChange(): void {
        this.getIncentives();
    }

    onIncentiveDateChange(): void {
        this.getIncentives();
    }

    clearIncentiveFromDate(): void {
        this.incentiveFromDate = null;
        this.getIncentives();
    }

    clearIncentiveToDate(): void {
        this.incentiveToDate = null;
        this.getIncentives();
    }

    clearIncentiveFilters(): void {
        this.incentiveSearch = '';
        this.incentiveUserId = '';
        this.incentiveFromDate = null;
        this.incentiveToDate = null;
        this.getIncentives();
    }

    setActiveTab(tab: 'incentives' | 'sales'): void {
        this.activeTab = tab;
    }

    openAddSalesPage(): void {
        this.router.navigate(['/reports/add-sales']);
    }

    searchCustomers(): void {
        this.getCustomers(this.customerSearch);
    }

    onCustomerChange(): void {
        this.salesPage = 1;
        this.getSalesList();
    }

    onSalesAssignedToChange(): void {
        this.salesPage = 1;
        this.getSalesList();
    }

    onSalesDateChange(): void {
        this.salesPage = 1;
        this.getSalesList();
    }

    clearSalesFromDate(): void {
        this.salesFromDate = null;
        this.onSalesDateChange();
    }

    clearSalesToDate(): void {
        this.salesToDate = null;
        this.onSalesDateChange();
    }

    clearSalesFilters(): void {
        this.selectedCustomerId = '';
        this.selectedSalesAssignedTo = '';
        this.salesFromDate = null;
        this.salesToDate = null;
        this.customerSearch = '';
        this.salesPage = 1;
        this.salesPaginator?.firstPage();
        this.getCustomers();
        this.getSalesList();
    }

    editSale(invoice: SalesRow): void {
        this.router.navigate(['/reports/add-sales'], { state: { sale: invoice } });
    }

    get incentiveItems(): FormArray {
        return this.incentiveForm.get('items') as FormArray;
    }

    openCreateIncentiveDialog(invoice: SalesRow): void {
        this.isIncentiveEditMode = false;
        this.selectedIncentiveInvoice = invoice;
        this.assignedIncentiveUsers = [];
        this.isLoadingIncentiveUsers = true;
        this.resetIncentiveForm(invoice, []);
        this.incentiveDialogRef = this.dialog.open(this.incentiveDialog, {
            width: '960px',
            maxWidth: '95vw',
        });
        this.loadAssignedIncentiveUsers(invoice);
    }

    openEditIncentiveDialog(invoice: SalesRow): void {
        this.selectedIncentiveInvoice = invoice;
        this.isIncentiveEditMode = true;
        this.assignedIncentiveUsers = [];
        this.isLoadingIncentiveUsers = true;
        this.resetIncentiveForm(invoice, []);
        this.incentiveDialogRef = this.dialog.open(this.incentiveDialog, {
            width: '960px',
            maxWidth: '95vw',
        });
        this.incentiveService.getIncentiveByInvoice(invoice.id).subscribe({
            next: (response) => {
                const incentive = response?.data?.incentive;

                if (!response?.success || !incentive) {
                    this.isLoadingIncentiveUsers = false;
                    this.closeIncentiveDialog();
                    this.toastr.error(
                        response?.message || 'Failed to load incentive details.',
                        'Error',
                    );
                    return;
                }

                this.loadAssignedIncentiveUsers(
                    invoice,
                    this.mapIncentiveRecord(incentive),
                );
            },
            error: (error) => {
                this.isLoadingIncentiveUsers = false;
                this.closeIncentiveDialog();
                this.toastr.error(
                    error?.error?.message || 'Failed to load incentive details.',
                    'Error',
                );
            },
        });
    }

    closeIncentiveDialog(): void {
        this.incentiveDialogRef?.close();
        this.selectedIncentiveInvoice = null;
        this.isIncentiveEditMode = false;
        this.assignedIncentiveUsers = [];
        this.isLoadingIncentiveUsers = false;
    }

    onIncentivePercentageChange(index: number): void {
        const totalAmount = Number(
            this.incentiveForm.get('incentive_amount')?.value || 0,
        );
        const itemGroup = this.incentiveItems.at(index) as FormGroup;
        const percentage = Number(itemGroup.get('percentage')?.value || 0);
        const incentiveAmount = (totalAmount * percentage) / 100;

        itemGroup.patchValue(
            { incentive_amount: Number(incentiveAmount.toFixed(2)) },
            { emitEvent: false },
        );
    }

    onOverallIncentivePercentageChange(): void {
        const totalAmount = Number(this.incentiveForm.get('total_amount')?.value || 0);
        const incentivePercentage = Number(
            this.incentiveForm.get('incentive_percentage')?.value || 0,
        );
        const incentiveAmount = Number(
            ((totalAmount * incentivePercentage) / 100).toFixed(2),
        );

        this.incentiveForm.patchValue(
            { incentive_amount: incentiveAmount },
            { emitEvent: false },
        );

        this.incentiveItems.controls.forEach((_, index) => {
            this.onIncentivePercentageChange(index);
        });
    }

    getTotalIncentivePercentage(): number {
        return this.incentiveItems
            .getRawValue()
            .reduce((sum: number, item: any) => sum + Number(item.percentage || 0), 0);
    }

    hasInvalidIncentivePercentageTotal(): boolean {
        return this.getTotalIncentivePercentage() > 100;
    }

    submitIncentive(): void {
        if (this.selectedIncentiveInvoice?.incentive_created && !this.isIncentiveEditMode) {
            this.toastr.info('Incentive already created for this invoice.', 'Info');
            this.closeIncentiveDialog();
            return;
        }

        if (this.incentiveForm.invalid || this.hasInvalidIncentivePercentageTotal()) {
            this.incentiveForm.markAllAsTouched();
            this.toastr?.error(
                this.hasInvalidIncentivePercentageTotal()
                    ? 'Total incentive percentage cannot be more than 100%.'
                    : 'Please fill all required incentive fields.',
                'Validation Error',
            );
            return;
        }

        const payload = {
            customer_id: String(this.selectedIncentiveInvoice?.customer_id || ''),
            invoice_id: String(this.selectedIncentiveInvoice?.id || ''),
            total_amount: Number(this.incentiveForm.get('incentive_amount')?.value || 0),
            items: this.incentiveItems.getRawValue().map((item: any) => ({
                user_id: String(item.user_id),
                percentage: Number(item.percentage || 0),
                incentive_amount: Number(item.incentive_amount || 0),
            })),
        };

        this.isSubmittingIncentive = true;
        const request$ =
            this.isIncentiveEditMode && this.selectedIncentiveInvoice?.id
                ? this.incentiveService.updateIncentiveByInvoice(
                      payload,
                      this.selectedIncentiveInvoice.id,
                  )
                : this.incentiveService.createIncentive(payload);

        request$.subscribe({
            next: (response) => {
                if (response?.success) {
                    this.toastr.success(
                        response?.message ||
                            (this.isIncentiveEditMode
                                ? 'Incentive updated successfully'
                                : 'Incentive created successfully'),
                        'Success',
                    );
                    this.closeIncentiveDialog();
                    this.getIncentives();
                    this.getSalesList();
                } else {
                    this.toastr.error(
                        response?.message ||
                            (this.isIncentiveEditMode
                                ? 'Failed to update incentive'
                                : 'Failed to create incentive'),
                        'Error',
                    );
                }
                this.isSubmittingIncentive = false;
            },
            error: (error) => {
                this.isSubmittingIncentive = false;
                this.toastr.error(error?.error?.message || 'Something went wrong.', 'Error');
                console.error('Incentive API error:', error);
            },
        });
    }

    private formatDateParam(date: Date): string {
        return formatDate(date, 'yyyy-MM-dd', 'en-US');
    }

    private initializeIncentiveForm(): void {
        this.incentiveForm = this.fb.group({
            total_amount: [0, [Validators.required, Validators.min(0)]],
            incentive_percentage: [
                0,
                [Validators.required, Validators.min(0), Validators.max(100)],
            ],
            incentive_amount: [0, [Validators.required, Validators.min(0)]],
            items: this.fb.array([]),
        });
    }

    private resetIncentiveForm(
        invoice: SalesRow,
        assignedUsers: any[] = [],
        incentiveRecord?: IncentiveRecord,
    ): void {
        const existingItems = incentiveRecord?.items || [];
        const totalAmount = incentiveRecord?.total_amount ?? Number(invoice?.grand_total || 0);
        const overallPercentage =
            incentiveRecord?.incentive_percentage ??
            existingItems.reduce(
                (sum: number, item: IncentiveItemRecord) =>
                    sum + Number(item.percentage || 0),
                0,
            );
        const overallIncentiveAmount = existingItems.reduce(
            (sum: number, item: IncentiveItemRecord) =>
                sum + Number(item.incentive_amount || 0),
            0,
        );
        const items = assignedUsers.map((user: any) => {
            const existingItem = existingItems.find(
                (item) => String(item.user_id) === String(user?.id || ''),
            );

            return this.fb.group({
                user_id: [user?.id || '', Validators.required],
                user_name: [user?.name || user?.user_name || 'N/A'],
                percentage: [
                    Number(existingItem?.percentage || 0),
                    [Validators.required, Validators.min(0), Validators.max(100)],
                ],
                incentive_amount: [
                    Number(existingItem?.incentive_amount || 0),
                    [Validators.required, Validators.min(0)],
                ],
            });
        });

        this.incentiveForm = this.fb.group({
            total_amount: [totalAmount, [Validators.required, Validators.min(0)]],
            incentive_percentage: [
                Number(overallPercentage || 0),
                [Validators.required, Validators.min(0), Validators.max(100)],
            ],
            incentive_amount: [
                Number(overallIncentiveAmount || 0),
                [Validators.required, Validators.min(0)],
            ],
            items: this.fb.array(items),
        });
    }

    private loadAssignedIncentiveUsers(
        invoice: SalesRow,
        incentiveRecord?: IncentiveRecord,
    ): void {
        const customerId = Number(invoice?.customer_id || 0);
        if (!customerId) {
            this.assignedIncentiveUsers = [];
            this.isLoadingIncentiveUsers = false;
            this.resetIncentiveForm(invoice, [], incentiveRecord);
            return;
        }

        this.studentService.getStudentById(customerId).subscribe({
            next: (response) => {
                const customer =
                    response?.customer || response?.data?.customer || response?.data || {};
                this.assignedIncentiveUsers = this.extractAssignedOwners(customer);
                this.resetIncentiveForm(
                    invoice,
                    this.assignedIncentiveUsers,
                    incentiveRecord,
                );
                this.isLoadingIncentiveUsers = false;
            },
            error: () => {
                this.assignedIncentiveUsers = [];
                this.resetIncentiveForm(invoice, [], incentiveRecord);
                this.isLoadingIncentiveUsers = false;
                this.toastr.error('Failed to load assigned users for this customer.', 'Error');
            },
        });
    }

    private extractAssignedOwners(customerData: any): any[] {
        const owners = customerData?.contact_owner || customerData?.assign_to;
        if (Array.isArray(owners)) {
            return owners;
        }
        if (owners) {
            return [owners];
        }
        return [];
    }

    private mapIncentiveRecord(incentive: any): IncentiveRecord {
        return {
            total_amount: Number(incentive?.total_amount || 0),
            incentive_percentage: Array.isArray(incentive?.items)
                ? incentive.items.reduce(
                      (sum: number, item: any) => sum + Number(item?.percentage || 0),
                      0,
                  )
                : 0,
            items: Array.isArray(incentive?.items)
                ? incentive.items.map((item: any) => ({
                      user_id: item?.user?.id || item?.user_id || '',
                      user_name:
                          item?.user?.name ||
                          item?.user?.user_name ||
                          'N/A',
                      percentage: Number(item?.percentage || 0),
                      incentive_amount: Number(item?.incentive_amount || 0),
                  }))
                : [],
        };
    }

    private syncReportsRoute(): void {
        this.route.queryParams.subscribe((params) => {
            this.activeTab = params['tab'] === 'incentives' ? 'incentives' : 'sales';
        });
    }

    private getCustomers(search?: string): void {
        let params = new HttpParams();
        if (search) {
            params = params.set('search', search);
        }

        this.studentService.getStudent(1, params).subscribe({
            next: (response) => {
                this.customers = response?.success ? response.data?.customer || [] : [];
            },
            error: () => {
                this.customers = [];
            },
        });
    }

    private getSalesList(): void {
        const params = this.invoiceService.buildListParams({
            customer_id: this.selectedCustomerId,
            assigned_to: this.selectedSalesAssignedTo,
            from_date: this.salesFromDate ? this.formatDateParam(this.salesFromDate) : '',
            to_date: this.salesToDate ? this.formatDateParam(this.salesToDate) : '',
        });

        this.invoiceService.getInvoiceList(this.salesPage, params).subscribe({
            next: (response) => {
                if (response?.success) {
                    this.salesRows = this.mapSalesRows(response.data?.invoices || []);
                    this.salesTotalRecords =
                        response.data?.total || response.data?.count || this.salesRows.length;
                    this.salesTotalAmount = Number(response.data?.total_amount || 0);
                    this.salesDataSource.data = this.salesRows;
                } else {
                    this.salesRows = [];
                    this.salesDataSource.data = [];
                    this.salesTotalRecords = 0;
                    this.salesTotalAmount = 0;
                }
            },
            error: () => {
                this.salesRows = [];
                this.salesDataSource.data = [];
                this.salesTotalRecords = 0;
                this.salesTotalAmount = 0;
            },
        });
    }

    private mapSalesRows(invoices: any[]): SalesRow[] {
        return invoices.map((invoice: any) => {
            const customer = invoice?.admin || invoice?.customer || {};
            const customerName =
                customer?.firstName ||
                customer?.customer_name ||
                customer?.company_name ||
                customer?.name ||
                customer?.user_name ||
                'N/A';
            const contactOwner = this.formatContactOwners(customer?.contact_owner);
            const mappedItems = Array.isArray(invoice?.items)
                ? invoice.items.map((item: any) => ({
                      id: item.id,
                      service_id: item?.service?.id || item?.service_id,
                          product_id:
                              item?.service?.master_product?.id ||
                              item?.service?.product?.id ||
                              item?.product?.id ||
                              item?.master_product?.id ||
                              item?.product_id ||
                              '',
                      product_name:
                          item?.product?.name ||
                          item?.master_product?.name ||
                          item?.service?.master_product?.name ||
                          'N/A',
                      productCategory: item?.service?.category || item?.category || '',
                      service_name: item?.service?.service_name || 'N/A',
                      qty: Number(item.qty || 0),
                      price: Number(item.price || 0),
                      tax: Number(item.tax || 0),
                      tax_rate: Number(item?.service?.tax || 0),
                      total: Number(item.total || 0),
                  }))
                : [];

            return {
                id: invoice.id,
                customer_id: customer?.id || invoice?.admin_id || '',
                customer_name: customerName,
                contact_owner: contactOwner,
                invoice_no: invoice.invoice_no || 'N/A',
                incentive_created: Boolean(invoice?.incentive_created),
                grand_total: Number(invoice.grand_total || 0),
                created_at: invoice.createdAt,
                item_count: mappedItems.length,
                service_name: mappedItems[0]?.service_name || 'N/A',
                qty: mappedItems.reduce(
                    (sum: number, item: SalesItemRow) => sum + item.qty,
                    0,
                ),
                price: mappedItems.reduce(
                    (sum: number, item: SalesItemRow) => sum + item.price,
                    0,
                ),
                tax: mappedItems.reduce(
                    (sum: number, item: SalesItemRow) => sum + item.tax,
                    0,
                ),
                item_total: mappedItems.reduce(
                    (sum: number, item: SalesItemRow) => sum + item.total,
                    0,
                ),
                items: mappedItems,
            };
        });
    }

    private formatContactOwners(owners: any): string {
        if (Array.isArray(owners)) {
            const ownerNames = owners
                .map((owner: any) => owner?.name || owner?.user_name || owner)
                .filter(Boolean);

            return ownerNames.length ? ownerNames.join(', ') : 'N/A';
        }

        return owners?.name || owners?.user_name || owners || 'N/A';
    }
}

interface SalesItemRow {
    id?: any;
    service_id: any;
    product_id?: any;
    product_name?: string;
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
    contact_owner: string;
    invoice_no: string;
    incentive_created: boolean;
    grand_total: number;
    created_at: any;
    item_count: number;
    service_name: string;
    qty: number;
    price: number;
    tax: number;
    item_total: number;
    items: SalesItemRow[];
}

interface IncentiveItemRecord {
    user_id: any;
    user_name: string;
    percentage: number;
    incentive_amount: number;
}

interface IncentiveRecord {
    total_amount: number;
    incentive_percentage: number;
    items: IncentiveItemRecord[];
}
