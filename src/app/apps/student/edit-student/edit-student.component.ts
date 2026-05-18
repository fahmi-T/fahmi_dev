import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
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
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { HttpParams } from '@angular/common/http';
import { FileUploadModule } from '@iplab/ngx-file-upload';
import { NgxEditorModule, Editor, Toolbar } from 'ngx-editor';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import { StudentService } from '../../../services/student.services';
import { ToastrService } from 'ngx-toastr';
import { CourseService } from '../../../services/course.service';
import { CountryCode, CountryList } from '../../../services/enums';
import { LeadsService } from '../../../services/lead.service';
import { CampaignService } from '../../../services/campaign.service';
import { UsersService } from '../../../services/users.service';
import {
    INDIA_STATE_DISTRICT_MAP,
    INDIA_STATE_OPTIONS,
    CUSTOMER_KIND_OPTIONS,
    CUSTOMER_TYPE_OPTIONS,
    INSTITUTE_TYPE_OPTIONS,
    TITLE_OPTIONS,
} from '../../../shared/crm-field-options';
import {
    CRM_PHONE_PATTERN,
    CRM_PINCODE_PATTERN,
    optionalEmailValidator,
    trimmedRequiredValidator,
} from '../../../shared/crm-form-validators';

interface StudentItem {
    product_id: string;
    service_id: string;
    qty: number;
    price: number;
    tax: number;
    total: number;
    product_name?: string;
    service_name?: string;
}

@Component({
    selector: 'app-edit-student',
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
        MatDialogModule,
        ReactiveFormsModule,
        FileUploadModule,
        NgxEditorModule,
        CommonModule,
    ],
    templateUrl: './edit-student.component.html',
    styleUrls: ['./edit-student.component.scss'],
})
export class EditStudentComponent implements OnInit {
    studentForm!: FormGroup;
    studentImage: File | null = null;
    idProof: File | null = null;
    certificate: File | null = null;
    isSubmitting = false;

    countryCodes = Object.entries(CountryCode).map(([key, value]) => ({
        name: key.replace(/_/g, ' '), // e.g. UNITED_STATES → "UNITED STATES"
        dial_code: value,
    }));

    countryNames = Object.entries(CountryList).map(([key, value]) => ({
        name: key, // e.g. UNITED_STATES → "UNITED STATES"
        value: value,
    }));

    // Text Editor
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

    // File Uploader
    public multiple: boolean = false;

    isLoading = false;
    studentId: number | null = null;
    leadId: number | null = null;
    editMode: boolean = false;
    campaigns: any;
    users: any;
    page: number = 1;
    user_type: any;
    currentUserId: any;
    itemForm!: FormGroup;
    masterProducts: any[] = [];
    itemServiceOptions: any[][] = [];
    studentItems: StudentItem[] = [];
    editingItemIndex: number | null = null;
    itemDialogRef?: MatDialogRef<any>;
    @ViewChild('itemDialog') itemDialog!: TemplateRef<any>;
    titleOptions = TITLE_OPTIONS;
    stateOptions = INDIA_STATE_OPTIONS;
    filteredStateOptions = INDIA_STATE_OPTIONS;
    instituteTypeOptions = INSTITUTE_TYPE_OPTIONS;
    customerTypeOptions = CUSTOMER_TYPE_OPTIONS;
    customerKindOptions = CUSTOMER_KIND_OPTIONS;
    districtOptions: { value: string; label: string }[] = [];
    filteredDistrictOptions: { value: string; label: string }[] = [];
    stateSearchTerm = '';
    districtSearchTerm = '';

    constructor(
        @Inject(PLATFORM_ID) private platformId: Object,
        public themeService: CustomizerSettingsService,
        private formBuilder: FormBuilder,
        private studentService: StudentService,
        private router: Router,
        private route: ActivatedRoute,
        private toastr: ToastrService,
        private courseService: CourseService,
        private leadsService: LeadsService,
        private campaignService: CampaignService,
        private usersService: UsersService,
        private dialog: MatDialog,
    ) {}

    ngOnInit(): void {
        this.initializeForm();
        this.initializeItemForm();

        const isBrowser = isPlatformBrowser(this.platformId);

        if (isBrowser) {
            this.user_type = localStorage.getItem('user_type');
            this.currentUserId = this.getStoredProfileId();
            this.getCampaignList();
            this.getUserList();
            this.getCurrentUserProfile();
            this.getMasterProducts();
            this.editor = new Editor();
        }

        // Get student ID from route parameters
        // ✅ Get ID from query params
        this.route.queryParams.subscribe((params) => {
            this.studentId = params['student_id'] || null;
            this.leadId = params['lead_id'] || null;

            console.log('📌 Received student ID:', this.studentId);

            if (this.studentId) {
                this.editMode = true;
                if (isBrowser) {
                    this.loadStudentData();
                }
            }
            if (!this.studentId && this.leadId) {
                if (isBrowser) {
                    this.loadLeadData();
                }
            }
        });
    }

    ngOnDestroy(): void {
        if (isPlatformBrowser(this.platformId) && this.editor) {
            this.editor.destroy();
        }
    }

    private initializeForm(): void {
        this.studentForm = this.formBuilder.group({
            firstName: ['', [trimmedRequiredValidator()]],
            // lastName: ['', Validators.required],
            title: ['', Validators.required],
            company_name: ['', Validators.required],
            designation: ['', Validators.required],
            lead_value: ['', [Validators.required, Validators.min(0)]],
            phone: [
                '',
                [Validators.required, Validators.pattern(CRM_PHONE_PATTERN)],
            ],
            pincode: [
                '',
                [Validators.required, Validators.pattern(CRM_PINCODE_PATTERN)],
            ],
            whatsappNumber: [
                '',
                [Validators.required, Validators.pattern(CRM_PHONE_PATTERN)],
            ],
            email: ['', [optionalEmailValidator()]],
            address: [''],
            // otherStatus: ['', Validators.required],
            code: ['', Validators.required],
            district: [''],
            state: [''],
            user_location: ['', [trimmedRequiredValidator()]],
            institute_type: ['', Validators.required],
            customer_type: ['', Validators.required],
            remarks: ['', [trimmedRequiredValidator()]],
            // campaign_id: [''],
            contact_owner: [[], Validators.required],
        });
    }

    onStateChange(state: string, preserveDistrict: boolean = false): void {
        const districts = INDIA_STATE_DISTRICT_MAP[state] || [];
        this.districtOptions = districts.map((district) => ({
            value: district,
            label: district,
        }));
        this.districtSearchTerm = '';
        this.filteredDistrictOptions = this.districtOptions;

        if (!preserveDistrict) {
            this.studentForm.patchValue({ district: '' }, { emitEvent: false });
        }
    }

    onStateDropdownOpened(opened: boolean): void {
        if (opened) {
            this.filterStateOptions('');
        }
    }

    onDistrictDropdownOpened(opened: boolean): void {
        if (opened) {
            this.filterDistrictOptions('');
        }
    }

    filterStateOptions(searchTerm: string): void {
        this.stateSearchTerm = searchTerm;
        this.filteredStateOptions = this.filterOptions(this.stateOptions, searchTerm);
    }

    filterDistrictOptions(searchTerm: string): void {
        this.districtSearchTerm = searchTerm;
        this.filteredDistrictOptions = this.filterOptions(
            this.districtOptions,
            searchTerm,
        );
    }

    private filterOptions(
        options: { value: string; label: string }[],
        searchTerm: string,
    ): { value: string; label: string }[] {
        const normalizedSearchTerm = searchTerm.trim().toLowerCase();

        if (!normalizedSearchTerm) {
            return options;
        }

        return options.filter((option) =>
            option.label.toLowerCase().includes(normalizedSearchTerm),
        );
    }

    private initializeItemForm(): void {
        this.itemForm = this.formBuilder.group({
            items: this.formBuilder.array([]),
        });
    }

    get itemRows(): FormArray {
        return this.itemForm.get('items') as FormArray;
    }

    createItemRow(item?: Partial<StudentItem>): FormGroup {
        return this.formBuilder.group({
            product_id: ['', Validators.required],
            service_id: ['', Validators.required],
            qty: [item?.qty ?? 1, [Validators.required, Validators.min(1)]],
            price: [
                item?.price ?? 0,
                [Validators.required, Validators.min(0)],
            ],
            tax: [item?.tax ?? 0, [Validators.min(0)]],
            total: [{ value: item?.total ?? 0, disabled: true }],
        });
    }

    private loadStudentData(): void {
        if (!this.studentId) return;

        this.isLoading = true;
        this.studentService.getStudentById(this.studentId).subscribe({
            next: (response) => {
                if (response && response.success) {
                    const student = response.customer;

                    // Populate form with student data
                    this.studentForm.patchValue({
                        firstName: student.firstName || '',
                        title: student.title || '',
                        company_name: student.company_name || '',
                        designation: student.designation || '',
                        lead_value: student.lead_value || '',
                        phone: student.phone || '',
                        pincode: student.pincode || '',
                        whatsappNumber: student.whatsappNumber || '',
                        email: student.email || '',
                        address: student.address || '',
                        // otherStatus: student.otherStatus || '',
                        code: student?.code || '',
                        district: student?.district || '',
                        state: student?.state || '',
                        user_location: student?.user_location || '',
                        institute_type: student?.institute_type || '',
                        customer_type: student?.customer_type || '',
                        remarks: student?.remarks || '',
                        // campaign_id: student?.campaign?.id || student?.campaign_id || '',
                        contact_owner: Array.isArray(student?.contact_owner)
                            ? student.contact_owner.map(
                                  (owner: any) => owner?.id ?? owner,
                              )
                            : student?.contact_owner?.id
                              ? [student.contact_owner.id]
                              : student?.contact_owner
                                ? [student.contact_owner]
                                : [],
                    });
                    this.applyCurrentUserOwnerIfNeeded();
                    this.onStateChange(student?.state || '', true);

                    // Set editor content
                    this.editorContent = student.notes || '';
                    this.studentItems = this.mapStudentItems(
                        student?.items || student?.courses || []
                    );
                    this.updateLeadValueFromItems();
                    this.isLoading = false;
                } else {
                    // this.toastr.error('Failed to load student data', 'Error');
                    this.isLoading = false;
                }
            },
            error: (error) => {
                console.error('Error loading student:', error);
                // this.toastr.error('Error loading student data', 'Error');
                this.isLoading = false;
            },
        });
    }

    private loadLeadData(): void {
        if (!this.leadId) return;

        this.isLoading = true;
        this.leadsService.getLeadById(this.leadId).subscribe({
            next: (response) => {
                if (response && response.success) {
                    const lead = response.leads;

                    this.studentForm.patchValue({
                        firstName: lead?.customer_name || '',
                        title: lead?.title || '',
                        company_name: lead?.company_name || '',
                        designation: lead?.designation || '',
                        lead_value: lead?.lead_value || '',
                        phone: lead?.phone || '',
                        pincode: lead?.pincode || '',
                        whatsappNumber: lead?.phone || '',
                        email: lead?.email || '',
                        code: lead?.code || '',
                        district: lead?.district || '',
                        state: lead?.state || '',
                        user_location: lead?.user_location || '',
                        institute_type: lead?.institute_type || '',
                        remarks: lead?.remarks || '',
                        // campaign_id: lead?.campaign?.id || lead?.campaign_id || '',
                        contact_owner: Array.isArray(
                            lead?.contact_owner || lead?.assign_to,
                        )
                            ? (lead.contact_owner || lead.assign_to).map(
                                  (owner: any) => owner?.id ?? owner,
                              )
                            : lead?.contact_owner?.id
                              ? [lead.contact_owner.id]
                              : lead?.assign_to?.id
                                ? [lead.assign_to.id]
                                : lead?.contact_owner || lead?.assign_to
                                  ? [lead.contact_owner || lead.assign_to]
                                  : [],
                    });
                    this.applyCurrentUserOwnerIfNeeded();
                    this.onStateChange(lead?.state || '', true);

                    this.studentItems = this.mapStudentItems(
                        lead?.items || lead?.courses || []
                    );
                    this.updateLeadValueFromItems();
                    this.isLoading = false;
                } else {
                    this.isLoading = false;
                }
            },
            error: (error) => {
                console.error('Error loading lead:', error);
                this.isLoading = false;
            },
        });
    }

    onSubmit(): void {
        this.applyCurrentUserOwnerIfNeeded();

        if (this.studentForm.valid) {
            console.log('✅ Form Submitted:', this.studentForm.value);

            this.isSubmitting = true;
            const payload = this.buildStudentPayload();

            if (this.editMode) {
                this.studentService
                    .updateStudent(payload, this.studentId)
                    .subscribe({
                        next: (response) => {
                            if (response && response.success) {
                                this.loadStudentData();

                                this.certificate = null;
                                this.studentImage = null;
                                this.idProof = null;
                                this.toastr.success(
                                    response?.message || 'Updated successfully',
                                    'Success',
                                );
                            } else {
                                this.toastr.error(
                                    this.getApiErrorMessage(
                                        response,
                                        'Failed to Update student',
                                    ),
                                    'Error',
                                );
                            }
                            this.isSubmitting = false;
                        },
                        error: (error) => {
                            console.error('Error Updated student:', error);
                            this.toastr.error(
                                this.getApiErrorMessage(
                                    error,
                                    'Error Update student',
                                ),
                                'Error',
                            );
                            this.isSubmitting = false;
                        },
                    });
            } else {
                this.studentService.createStudent(payload).subscribe({
                    next: (response) => {
                        if (response && response.success) {
                            this.router.navigate(['/student']);

                            this.certificate = null;
                            this.studentImage = null;
                            this.idProof = null;
                            this.toastr.success(
                                response?.message || 'Created successfully',
                                'Success',
                            );
                        } else {
                            this.toastr.error(
                                this.getApiErrorMessage(
                                    response,
                                    'Failed to Create student',
                                ),
                                'Error',
                            );
                        }
                        this.isSubmitting = false;
                    },
                    error: (error) => {
                        console.error('Error Create student:', error);
                        this.toastr.error(
                            this.getApiErrorMessage(
                                error,
                                'Error Create student',
                            ),
                            'Error',
                        );
                        this.isSubmitting = false;
                    },
                });
            }
        } else {
            console.log('❌ Invalid Form');
            this.studentForm.markAllAsTouched();
            this.toastr.error('Please fill all required fields correctly.', 'Validation Error');
        }
    }
    onFileSelected(event: any, type: string) {
        console.log('📂 File Upload Event:', event);

        let file: File | null = null;

        if (event instanceof File) {
            file = event; // case: emits single File
        } else if (Array.isArray(event)) {
            file = event[0]; // case: emits array of Files
        } else if (event?.file) {
            file = event.file; // case: emits { file: File, ... }
        } else if (event?.target?.files?.length) {
            file = event.target.files[0]; // fallback: native input
        }

        if (file) {
            if (type === 'studentImage') this.studentImage = file;
            if (type === 'idProof') this.idProof = file;
            if (type === 'certificate') this.certificate = file;
            console.log('✅ File captured:', file.name);
        } else {
            console.warn('⚠️ No file detected from event:', event);
        }
    }

    removeFile(type: string) {
        if (type === 'studentImage') this.studentImage = null;
        if (type === 'idProof') this.idProof = null;
        if (type === 'certificate') this.certificate = null;
    }

    onCancel(): void {
        this.router.navigate(['/students']);
    }

    openCreateInvoice(): void {
        if (!this.studentId) {
            this.toastr.error('Please save the customer before creating an invoice.', 'Error');
            return;
        }

        this.router.navigate(['/reports/add-sales'], {
            queryParams: {
                customer_id: this.studentId,
                returnUrl: this.router.url,
            },
        });
    }

    private markFormGroupTouched(): void {
        Object.keys(this.studentForm.controls).forEach((key) => {
            const control = this.studentForm.get(key);
            control?.markAsTouched();
        });
    }

    openItemDialog(index: number | null = null): void {
        this.editingItemIndex = index;
        this.itemRows.clear();
        this.itemServiceOptions = [];

        if (index !== null) {
            const item = this.studentItems[index];
            const row = this.createItemRow(item);
            row.patchValue({
                product_id: item.product_id,
                service_id: item.service_id,
            });
            this.itemRows.push(row);
            this.itemServiceOptions.push([]);
            this.loadServicesForProduct(item.product_id, 0, true);
        } else {
            this.addItemRow();
        }

        this.itemDialogRef = this.dialog.open(this.itemDialog, {
            width: '1280px',
            maxWidth: '98vw',
        });
    }

    closeItemDialog(): void {
        this.itemDialogRef?.close();
        this.editingItemIndex = null;
    }

    addItemRow(): void {
        this.itemRows.push(this.createItemRow());
        this.itemServiceOptions.push([]);
    }

    removeItemDialogRow(index: number): void {
        if (this.itemRows.length <= 1) {
            return;
        }

        this.itemRows.removeAt(index);
        this.itemServiceOptions.splice(index, 1);
    }

    onItemProductChange(productId: string, rowIndex: number): void {
        const row = this.itemRows.at(rowIndex) as FormGroup;

        row.patchValue({
            service_id: '',
            price: 0,
            tax: 0,
            total: 0,
        });
        this.loadServicesForProduct(productId, rowIndex);
    }

    onItemServiceChange(serviceId: string, rowIndex: number): void {
        const row = this.itemRows.at(rowIndex) as FormGroup;
        const service = (this.itemServiceOptions[rowIndex] || []).find(
            (item) => String(item.id) === String(serviceId)
        );

        if (!service) {
            return;
        }

        row.patchValue({
            price: this.parseNumber(service.price),
            tax: this.parseNumber(service.tax),
        });
        this.recalculateItemTotal(rowIndex);
    }

    recalculateItemTotal(rowIndex: number): void {
        const row = this.itemRows.at(rowIndex) as FormGroup;
        const qty = this.parseNumber(row.get('qty')?.value);
        const price = this.parseNumber(row.get('price')?.value);
        const tax = this.parseNumber(row.get('tax')?.value);
        const subtotal = qty * price;
        const total = subtotal + (subtotal * tax) / 100;

        row.patchValue({ total: Number(total.toFixed(2)) }, { emitEvent: false });
    }

    saveStudentItem(): void {
        if (this.itemForm.invalid) {
            this.itemForm.markAllAsTouched();
            return;
        }

        this.itemRows.controls.forEach((_, index) =>
            this.recalculateItemTotal(index)
        );

        const items = this.itemForm.getRawValue().items.map(
            (value: any, index: number) => {
                const product = this.masterProducts.find(
                    (item) => String(item.id) === String(value.product_id)
                );
                const service = (this.itemServiceOptions[index] || []).find(
                    (item) => String(item.id) === String(value.service_id)
                );

                return {
                    product_id: String(value.product_id),
                    service_id: String(value.service_id),
                    qty: this.parseNumber(value.qty),
                    price: this.parseNumber(value.price),
                    tax: this.parseNumber(value.tax),
                    total: this.parseNumber(value.total),
                    product_name: product?.name || '',
                    service_name: service?.service_name || '',
                };
            }
        );

        if (this.editingItemIndex !== null) {
            const [firstItem, ...additionalItems] = items;
            this.studentItems[this.editingItemIndex] = firstItem;
            this.studentItems = [...this.studentItems, ...additionalItems];
        } else {
            this.studentItems = [...this.studentItems, ...items];
        }

        this.updateLeadValueFromItems();
        this.closeItemDialog();
    }

    removeStudentItem(index: number): void {
        this.studentItems = this.studentItems.filter(
            (_, itemIndex) => itemIndex !== index
        );
        this.updateLeadValueFromItems();
    }
    private getCampaignList(): void {
        this.campaignService.getCampaignList(this.page).subscribe({
            next: (response) => {
                if (response && response.data) {
                    this.campaigns = response.data?.campaigns || [];
                } else {
                    console.error('Failed to load campaigns:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }
    private getUserList(): void {
        this.usersService.getActiveUsers(this.page).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.users = response.data?.users || [];
                } else {
                    console.error('Failed to load users:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }

    get canSelectContactOwner(): boolean {
        const type = this.getCurrentUserType();
        return type === 'ADMIN' || type === 'TEAM_LEAD';
    }

    private getCurrentUserType(): string {
        return String(this.user_type || '').trim().toUpperCase();
    }

    private getCurrentUserProfile(): void {
        this.usersService.getProfile().subscribe({
            next: (response) => {
                if (response?.success) {
                    this.currentUserId = response.data?.id || this.currentUserId;
                    this.user_type = response.data?.user_type || this.user_type;
                    if (this.currentUserId) {
                        localStorage.setItem('user_id', String(this.currentUserId));
                    }
                    this.applyCurrentUserOwnerIfNeeded();
                }
            },
            error: (error) => {
                console.error('Failed to load current user profile:', error);
            },
        });
    }

    private applyCurrentUserOwnerIfNeeded(): void {
        if (this.getCurrentUserType() !== 'USER' || !this.currentUserId) {
            return;
        }

        this.studentForm?.patchValue(
            { contact_owner: [this.currentUserId] },
            { emitEvent: false },
        );
    }

    private getStoredProfileId(): any {
        try {
            const profile = JSON.parse(localStorage.getItem('profile') || 'null');
            return (
                localStorage.getItem('user_id') ||
                localStorage.getItem('admin_id') ||
                profile?.id ||
                profile?.user?.id ||
                null
            );
        } catch {
            return localStorage.getItem('user_id') || localStorage.getItem('admin_id');
        }
    }

    private getMasterProducts(): void {
        let params = new HttpParams();
        params = params.set('status', 'true');

        this.courseService.getMasterProducts(1, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.masterProducts = response.data?.master_products || [];
                } else {
                    console.error('Failed to load products:', response?.message);
                    this.masterProducts = [];
                }
            },
            error: (error) => {
                console.error('API error:', error);
                this.masterProducts = [];
            },
        });
    }

    private loadServicesForProduct(
        productId: string,
        rowIndex: number,
        preserveSelection: boolean = false
    ): void {
        if (!productId) {
            this.itemServiceOptions[rowIndex] = [];
            return;
        }

        let params = new HttpParams();
        params = params.set('product_id', productId);
        params = params.set('status', 'true');

        this.courseService.getCourse(1, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.itemServiceOptions[rowIndex] =
                        response.data?.services || [];
                    if (!preserveSelection) {
                        const row = this.itemRows.at(rowIndex) as FormGroup;
                        row.patchValue({ service_id: '' });
                    }
                } else {
                    console.error('Failed to load services:', response?.message);
                    this.itemServiceOptions[rowIndex] = [];
                }
            },
            error: (error) => {
                console.error('API error:', error);
                this.itemServiceOptions[rowIndex] = [];
            },
        });
    }

    private buildStudentPayload(): any {
        const formValue = this.studentForm.getRawValue();

        return {
            firstName: formValue.firstName || '',
            title: formValue.title || '',
            company_name: formValue.company_name || '',
            designation: formValue.designation || '',
            lead_value: this.parseNumber(formValue.lead_value),
            phone: formValue.phone || '',
            pincode: formValue.pincode || '',
            whatsappNumber: formValue.whatsappNumber || '',
            email: formValue.email || '',
            address: formValue.address || '',
            code: formValue.code || '',
            district: formValue.district || '',
            state: formValue.state || '',
            user_location: formValue.user_location || '',
            institute_type: formValue.institute_type || '',
            customer_type: formValue.customer_type || '',
            remarks: formValue.remarks || '',
            contact_owner: Array.isArray(formValue.contact_owner)
                ? formValue.contact_owner.map((id: any) => String(id))
                : [],
            items: this.studentItems.map((item) => ({
                product_id: String(item.product_id),
                service_id: String(item.service_id),
                qty: this.parseNumber(item.qty),
                price: this.parseNumber(item.price),
                tax: this.parseNumber(item.tax),
                total: this.parseNumber(item.total),
            })),
        };
    }

    private mapStudentItems(items: any[]): StudentItem[] {
        return items.map((item) => ({
            product_id: String(item?.product?.id || item?.product_id || item?.master_product?.id || ''),
            service_id: String(item?.service?.id || item?.service_id || item?.id || ''),
            qty: this.parseNumber(item?.qty || 1),
            price: this.parseNumber(item?.price || item?.service?.price),
            tax: this.parseNumber(item?.tax || item?.service?.tax),
            total: this.parseNumber(item?.total || item?.price || item?.service?.price),
            product_name: item?.product?.name || item?.master_product?.name || '',
            service_name: item?.service?.service_name || item?.service_name || '',
        }));
    }

    private updateLeadValueFromItems(): void {
        const leadValue = this.studentItems.reduce(
            (sum, item) => sum + this.parseNumber(item.total),
            0
        );
        this.studentForm.patchValue(
            { lead_value: leadValue },
            { emitEvent: false }
        );
    }

    private parseNumber(value: any): number {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    private getApiErrorMessage(
        responseOrError: any,
        fallbackMessage: string,
    ): string {
        return (
            responseOrError?.message ||
            responseOrError?.error?.message ||
            fallbackMessage
        );
    }

}
