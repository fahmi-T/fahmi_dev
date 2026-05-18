import { CommonModule, isPlatformBrowser, NgIf } from '@angular/common';
import { HttpParams } from '@angular/common/http';
import {
    Component,
    Inject,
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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FileUploadModule } from '@iplab/ngx-file-upload';
import { ToastrService } from 'ngx-toastr';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import { CampaignService } from '../../../services/campaign.service';
import { ContactService } from '../../../services/contact.service';
import { CourseService } from '../../../services/course.service';
import { CountryCode, LeadStatus } from '../../../services/enums';
import { LeadsService } from '../../../services/lead.service';
import { UsersService } from '../../../services/users.service';
import { LeadSourceSelectComponent } from '../../../shared/lead-source-select/lead-source-select.component';
import {
    INDIA_STATE_DISTRICT_MAP,
    INDIA_STATE_OPTIONS,
    INSTITUTE_TYPE_OPTIONS,
    LEAD_LOST_REASON_OPTIONS,
    LEAD_STATUS_OPTIONS,
    TITLE_OPTIONS,
} from '../../../shared/crm-field-options';
import {
    CRM_PHONE_PATTERN,
    CRM_PINCODE_PATTERN,
    optionalEmailValidator,
    trimmedRequiredValidator,
} from '../../../shared/crm-form-validators';

interface LeadItem {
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
    selector: 'app-c-create-lead',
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
        NgIf,
        CommonModule,
        LeadSourceSelectComponent,
    ],
    templateUrl: './c-create-lead.component.html',
    styleUrl: './c-create-lead.component.scss',
})
export class CCreateLeadComponent {
    public multiple: boolean = false;
    taskCreated: boolean = false;
    contactId: string | null = null;
    leadId: string | null = null;

    leadFromContactMode: boolean = false;
    leadForm!: FormGroup;
    itemForm!: FormGroup;
    isSubmitting = false;
    editMode: boolean = false;
    selectedFile: File | null = null;
    page: number = 1;
    user_type: any;
    users: any;
    campaigns: any;
    masterProducts: any[] = [];
    currentUserId: any;
    itemServiceOptions: any[][] = [];
    leadItems: LeadItem[] = [];
    editingItemIndex: number | null = null;
    itemDialogRef?: MatDialogRef<any>;
    @ViewChild('itemDialog') itemDialog!: TemplateRef<any>;

    titleOptions = TITLE_OPTIONS;
    stateOptions = INDIA_STATE_OPTIONS;
    filteredStateOptions = INDIA_STATE_OPTIONS;
    instituteTypeOptions = INSTITUTE_TYPE_OPTIONS;
    leadStatusOptions = LEAD_STATUS_OPTIONS;
    leadLostReasonOptions = LEAD_LOST_REASON_OPTIONS;
    districtOptions: { value: string; label: string }[] = [];
    filteredDistrictOptions: { value: string; label: string }[] = [];
    stateSearchTerm = '';
    districtSearchTerm = '';

    countryCodes = Object.entries(CountryCode).map(([key, value]) => ({
        name: key.replace(/_/g, ' '),
        dial_code: value,
    }));

    constructor(
        public themeService: CustomizerSettingsService,
        private route: ActivatedRoute,
        private fb: FormBuilder,
        private contactService: ContactService,
        private leadsService: LeadsService,
        private usersService: UsersService,
        private toastr: ToastrService,
        private courseService: CourseService,
        private router: Router,
        private campaignService: CampaignService,
        private dialog: MatDialog,
        @Inject(PLATFORM_ID) private platformId: object
    ) {}

    ngOnInit(): void {
        this.initializeleadForm();
        this.initializeItemForm();
        this.watchLeadStatus();

        const isBrowser = isPlatformBrowser(this.platformId);

        if (isBrowser) {
            this.user_type = localStorage.getItem('user_type');
            this.currentUserId = this.getStoredProfileId();
            this.getUserList();
            this.getCurrentUserProfile();
            this.getCampaignList();
            this.getMasterProducts();
        }

        this.route.queryParams.subscribe((params) => {
            this.contactId = params['contact_id'] || null;
            this.leadId = params['lead_id'] || null;

            if (this.contactId) {
                this.leadFromContactMode = true;
                if (isBrowser) {
                    this.loadContactDetails(this.contactId);
                }
            }

            if (this.leadId) {
                this.editMode = true;
                if (isBrowser) {
                    this.loadLeadDetails(this.leadId);
                }
            }
        });
    }

    onFileSelect(event: any) {
        this.selectedFile = event.target.files[0];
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
            this.leadForm.patchValue({ district: '' }, { emitEvent: false });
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

    initializeleadForm() {
        this.leadForm = this.fb.group({
            customer_name: ['', [trimmedRequiredValidator()]],
            title: [''],
            company_name: [''],
            designation: [''],
            lead_value: ['', [Validators.min(0)]],
            email: ['', [optionalEmailValidator()]],
            phone: [
                '',
                [Validators.required, Validators.pattern(CRM_PHONE_PATTERN)],
            ],
            pincode: [
                '',
                [Validators.required, Validators.pattern(CRM_PINCODE_PATTERN)],
            ],
            status: ['', Validators.required],
            lost_reason: [''],
            lead_source: ['', Validators.required],
            created_date: [''],
            assign_to: [[], Validators.required],
            code: ['', Validators.required],
            district: [''],
            state: [''],
            user_location: [''],
            institute_type: [''],
            remarks: [''],
        });
    }

    initializeItemForm() {
        this.itemForm = this.fb.group({
            items: this.fb.array([]),
        });
    }

    get itemRows(): FormArray {
        return this.itemForm.get('items') as FormArray;
    }

    createItemRow(item?: Partial<LeadItem>): FormGroup {
        return this.fb.group({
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

    loadContactDetails(id: any) {
        this.contactService.getContactById(id).subscribe({
            next: (response) => {
                if (response.success) {
                    const contact = response?.contact;

                    this.leadForm.patchValue({
                        contact_id: contact?.unique_id,
                        customer_name: contact?.contact_name,
                        title: contact?.title || '',
                        company_name: contact?.company_name || '',
                        designation: contact?.designation || '',
                        lead_value: contact?.lead_value || '',
                        email: contact?.email,
                        phone: contact?.phone,
                        lead_source: contact?.lead_source,
                        assign_to: Array.isArray(contact?.contact_owner)
                            ? contact.contact_owner.map(
                                  (owner: any) => owner?.id ?? owner
                              )
                            : contact?.contact_owner?.id
                              ? [contact.contact_owner.id]
                              : contact?.contact_owner
                                ? [contact.contact_owner]
                                : [],
                        code: contact?.code || '',
                        district: contact?.district || '',
                        state: contact?.state || '',
                        user_location: contact?.user_location || '',
                        institute_type: contact?.institute_type || '',
                        remarks: contact?.remarks || '',
                    });
                    this.applyCurrentUserOwnerIfNeeded();
                    this.onStateChange(contact?.state || '', true);
                } else {
                    console.log('Lead not found.');
                }
            },
            error: (err) => {
                console.error('Error loading contact:', err);
            },
        });
    }

    loadLeadDetails(id: any) {
        this.leadsService.getLeadById(id).subscribe({
            next: (response) => {
                if (response.success) {
                    const leads = response.leads;

                    this.leadForm.patchValue({
                        contact_id: leads?.unique_id,
                        customer_name: leads?.customer_name,
                        title: leads?.title || '',
                        company_name: leads?.company_name || '',
                        designation: leads?.designation || '',
                        lead_value: leads?.lead_value || '',
                        email: leads?.email,
                        phone: leads?.phone,
                        pincode: leads?.pincode,
                        status: leads?.status,
                        lost_reason:
                            leads?.lost_reason ||
                            leads?.lostReason ||
                            leads?.loss_reason ||
                            '',
                        lead_source: leads?.lead_source,
                        created_date: leads?.created_date,
                        code: leads.code || '',
                        district: leads?.district || '',
                        state: leads?.state || '',
                        user_location: leads?.user_location || '',
                        institute_type: leads?.institute_type || '',
                        remarks: leads?.remarks || '',
                        assign_to: Array.isArray(leads?.assign_to)
                            ? leads.assign_to.map(
                                  (owner: any) => owner?.id ?? owner
                              )
                            : leads?.assign_to?.id
                              ? [leads.assign_to.id]
                              : leads?.assign_to
                                ? [leads.assign_to]
                                : [],
                    });
                    this.applyCurrentUserOwnerIfNeeded();
                    this.onStateChange(leads?.state || '', true);

                    this.leadItems = this.mapLeadItems(leads?.items || []);
                    this.updateLeadValueFromItems();
                } else {
                    this.toastr.error(
                        response?.message || 'Lead not found.',
                        'Error'
                    );
                }
            },
            error: (err) => {
                console.error('Error loading Lead:', err);
                this.toastr.error(
                    err?.error?.message || 'Failed to load Lead details.',
                    'Error'
                );
            },
        });
    }

    createLead(): void {
        this.applyCurrentUserOwnerIfNeeded();

        if (this.leadForm.invalid) {
            this.leadForm.markAllAsTouched();
            this.toastr.error('Please fill all required fields correctly.', 'Validation Error');
            return;
        }

        this.isSubmitting = true;
        const payload = this.buildLeadPayload();

        if (this.editMode) {
            this.leadsService.updateLead(payload, this.leadId).subscribe({
                next: (response) => {
                    this.isSubmitting = false;

                    if (response.success) {
                        this.toastr.success(
                            response.message || 'Lead Updated successfully',
                            'Success'
                        );
                    } else {
                        this.toastr.error(
                            response.message || 'Failed to Update Lead.',
                            'Error'
                        );
                    }
                },
                error: (error) => {
                    this.isSubmitting = false;
                    this.toastr.error(
                        error?.error?.message || 'Something went wrong.',
                        'Error'
                    );
                    console.error('API error:', error);
                },
            });
        } else {
            if (this.contactId) {
                payload.contact = this.contactId;
            }

            this.leadsService.createLead(payload).subscribe({
                next: (response) => {
                    this.isSubmitting = false;

                    if (response.success) {
                        this.leadForm.reset();
                        this.leadItems = [];
                        this.toastr.success(
                            response.message || 'Lead Added successfully',
                            'Success'
                        );
                        this.router.navigate(['/crm-page/leads']);
                    } else {
                        this.toastr.error(
                            response.message || 'Failed to Add Lead.',
                            'Error'
                        );
                    }
                },
                error: (error) => {
                    this.isSubmitting = false;
                    this.toastr.error(
                        error?.error?.message || 'Something went wrong.',
                        'Error'
                    );
                    console.error('API error:', error);
                },
            });
        }
    }

    openItemDialog(index: number | null = null): void {
        this.editingItemIndex = index;
        this.itemRows.clear();
        this.itemServiceOptions = [];

        if (index !== null) {
            const item = this.leadItems[index];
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

    saveLeadItem(): void {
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
            this.leadItems[this.editingItemIndex] = firstItem;
            this.leadItems = [...this.leadItems, ...additionalItems];
        } else {
            this.leadItems = [...this.leadItems, ...items];
        }

        this.updateLeadValueFromItems();
        this.closeItemDialog();
    }

    removeLeadItem(index: number): void {
        this.leadItems = this.leadItems.filter(
            (_, itemIndex) => itemIndex !== index
        );
        this.updateLeadValueFromItems();
    }

    isLeadLost(): boolean {
        return this.leadForm?.get('status')?.value === LeadStatus.LOST;
    }

    onCancel(): void {
        this.router.navigate(['/crm-page/leads']);
    }

    private watchLeadStatus(): void {
        this.leadForm.get('status')?.valueChanges.subscribe((status) => {
            const lostReason = this.leadForm.get('lost_reason');

            if (status === LeadStatus.LOST) {
                lostReason?.setValidators([Validators.required]);
            } else {
                lostReason?.clearValidators();
                lostReason?.setValue('');
            }

            lostReason?.updateValueAndValidity();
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

        this.leadForm?.patchValue(
            { assign_to: [this.currentUserId] },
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

    private getCampaignList(): void {
        let params = new HttpParams();
        this.campaignService.getCampaignList(this.page, params).subscribe({
            next: (response) => {
                if (response && response.data) {
                    this.campaigns = response.data?.campaigns || [];
                } else {
                    console.error(
                        'Failed to load campaigns:',
                        response?.message
                    );
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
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

    private buildLeadPayload(): any {
        const formValue = this.leadForm.getRawValue();

        return {
            customer_name: formValue.customer_name || '',
            title: formValue.title || '',
            company_name: formValue.company_name || '',
            designation: formValue.designation || '',
            email: formValue.email || '',
            phone: formValue.phone || '',
            lead_source: formValue.lead_source || '',
            district: formValue.district || '',
            state: formValue.state || '',
            user_location: formValue.user_location || '',
            institute_type: formValue.institute_type || '',
            pincode: formValue.pincode || '',
            assign_to: Array.isArray(formValue.assign_to)
                ? formValue.assign_to.map((id: any) => String(id))
                : [],
            status: formValue.status || '',
            lead_value: this.parseNumber(formValue.lead_value),
            code: formValue.code || '',
            remarks: formValue.remarks || '',
            lost_reason:
                formValue.status === LeadStatus.LOST
                    ? formValue.lost_reason || ''
                    : '',
            items: this.leadItems.map((item) => ({
                product_id: String(item.product_id),
                service_id: String(item.service_id),
                qty: this.parseNumber(item.qty),
                price: this.parseNumber(item.price),
                tax: this.parseNumber(item.tax),
                total: this.parseNumber(item.total),
            })),
        };
    }

    private mapLeadItems(items: any[]): LeadItem[] {
        return items.map((item) => ({
            product_id: String(item?.product?.id || item?.product_id || ''),
            service_id: String(item?.service?.id || item?.service_id || ''),
            qty: this.parseNumber(item?.qty),
            price: this.parseNumber(item?.price),
            tax: this.parseNumber(item?.tax),
            total: this.parseNumber(item?.total),
            product_name: item?.product?.name || '',
            service_name: item?.service?.service_name || '',
        }));
    }

    private updateLeadValueFromItems(): void {
        const leadValue = this.leadItems.reduce(
            (sum, item) => sum + this.parseNumber(item.total),
            0
        );
        this.leadForm.patchValue(
            { lead_value: leadValue },
            { emitEvent: false }
        );
    }

    private parseNumber(value: any): number {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : 0;
    }
}
