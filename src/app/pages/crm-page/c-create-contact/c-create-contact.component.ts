import { Component, Inject, PLATFORM_ID } from '@angular/core';
import {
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
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FileUploadModule } from '@iplab/ngx-file-upload';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import { ContactService } from '../../../services/contact.service';
import { ToastrService } from 'ngx-toastr';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { CourseService } from '../../../services/course.service';
import { UsersService } from '../../../services/users.service';
import { HttpParams } from '@angular/common/http';
import { SchoolService } from '../../../services/school.service';
import { CountryCode } from '../../../services/enums';
import { CampaignService } from '../../../services/campaign.service';
import { LeadSourceSelectComponent } from '../../../shared/lead-source-select/lead-source-select.component';
import {
    ACTIVE_INACTIVE_OPTIONS,
    INDIA_STATE_DISTRICT_MAP,
    INDIA_STATE_OPTIONS,
    INSTITUTE_TYPE_OPTIONS,
    TITLE_OPTIONS,
    PRODUCT_OPTIONS,
} from '../../../shared/crm-field-options';
import {
    CRM_PHONE_PATTERN,
    optionalEmailValidator,
    trimmedRequiredValidator,
} from '../../../shared/crm-form-validators';

@Component({
    selector: 'app-c-create-contact',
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
        CommonModule,
        LeadSourceSelectComponent,
    ],
    templateUrl: './c-create-contact.component.html',
    styleUrl: './c-create-contact.component.scss',
})
export class CCreateContactComponent {
    contactForm!: FormGroup;
    isSubmitting = false;
    contactId: string | null = null; // 👈 Store the ID here
    editMode: boolean = false;
    selectedFile: File | null = null;
    courses: any;
    campaigns: any;
    page: number = 1;
    user_type: any;
    users: any;
    currentUserId: any;
    school: any;
    productOptions = PRODUCT_OPTIONS;
    titleOptions = TITLE_OPTIONS;
    instituteTypeOptions = INSTITUTE_TYPE_OPTIONS;
    activeInactiveOptions = ACTIVE_INACTIVE_OPTIONS;
    stateOptions = INDIA_STATE_OPTIONS;
    filteredStateOptions = INDIA_STATE_OPTIONS;
    districtOptions: { value: string; label: string }[] = [];
    filteredDistrictOptions: { value: string; label: string }[] = [];
    stateSearchTerm = '';
    districtSearchTerm = '';

        countryCodes = Object.entries(CountryCode).map(([key, value]) => ({
    name: key.replace(/_/g, ' '), // e.g. UNITED_STATES → "UNITED STATES"
    dial_code: value,
  }));

    // File Uploader
    public multiple: boolean = false;

    constructor(
        public themeService: CustomizerSettingsService,
        private fb: FormBuilder,
        private toastr: ToastrService,
        private contactService: ContactService,
        private route: ActivatedRoute, // 👈 Inject ActivatedRoute
        private courseService: CourseService,
        private usersService: UsersService,
        private router: Router,
        private schoolService: SchoolService,
        private campaignService: CampaignService,
        @Inject(PLATFORM_ID) private platformId: object
    ) {}

    ngOnInit(): void {
        this.initializeContactForm();

        const isBrowser = isPlatformBrowser(this.platformId);

        if (isBrowser) {
            this.user_type = localStorage.getItem('user_type');
            this.currentUserId = this.getStoredProfileId();
            console.log('user_type', this.user_type);

            this.getUserList();
            this.getCurrentUserProfile();
            this.getCampaignList();
        }
        // this.getSchoolList();

        // ✅ Get ID from query params
        this.route.queryParams.subscribe((params) => {
            this.contactId = params['contact_id'] || null;
            console.log('📌 Received Contact ID:', this.contactId);

            // If we have an ID, it’s an edit — fetch contact details
            if (this.contactId) {
                this.editMode = true;
                if (isBrowser) {
                    this.loadContactDetails(this.contactId);
                }
            }
        });
    }

    initializeContactForm() {
        this.contactForm = this.fb.group({
            // contact_id: ['', Validators.required],
            // school_name: [''],
            contact_name: ['', [trimmedRequiredValidator()]],
            title: [''],
            company_name: [''],
            designation: [''],
            email: ['', [optionalEmailValidator()]],
            phone: [
                '',
                [Validators.required, Validators.pattern(CRM_PHONE_PATTERN)],
            ],
            productCategory: [''],
            courses: [[]],
            status: [''],
            lead_source: ['', Validators.required],
            contact_owner: [[], Validators.required],
            code: ['', Validators.required],
            district: [''],
            state: [''],
            user_location: [''],
            institute_type: [''],
            // campaign_id: [''],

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
            this.contactForm.patchValue({ district: '' }, { emitEvent: false });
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

    createContact(): void {
        // Object.keys(this.contactForm.controls).forEach((key) => {
        //     console.log(key, this.contactForm.get(key)?.value);
        // });
        this.applyCurrentUserOwnerIfNeeded();

        if (this.contactForm.invalid) {
            console.log('********contact form not vlaid*******');

            this.contactForm.markAllAsTouched();
            this.toastr.error('Please fill all required fields correctly.', 'Validation Error');
            return;
        }
        this.isSubmitting = true;

        const formData = new FormData();
        const formValue = this.contactForm.getRawValue();
        Object.keys(formValue).forEach((key) => {
            const value = (formValue as any)[key];
            if (key === 'productCategory') {
                return;
            }
            if (
                (key === 'courses' || key === 'contact_owner') &&
                Array.isArray(value)
            ) {
                value.forEach((v: any) => formData.append(key, v));
                return;
            }
            formData.append(key, value);
        });

        if (this.selectedFile) {
            formData.append('contact_img', this.selectedFile);
        }

        if (this.editMode) {
            this.contactService
                .updateContact(formData, this.contactId)
                .subscribe({
                    next: (response) => {
                        if (response.success) {
                            this.isSubmitting = false;
                            this.toastr.success(
                                response.message ||
                                    'Contact Updated successfully',
                                'Success'
                            );
                            console.log('✅ Contact Updated successfully');
                        } else {
                            this.isSubmitting = false;

                            this.toastr.error(
                                response.message || 'Failed to Update Contact.',
                                'Error'
                            );
                            console.error('❌ add failed:', response.message);
                        }
                    },
                    error: (error) => {
                        this.isSubmitting = false;

                        this.toastr.error(
                            error?.error?.message || 'Something went wrong.',
                            'Error'
                        );

                        console.error('❌ API error:', error);
                    },
                });
        } else {
            this.contactService.createContact(formData).subscribe({
                next: (response) => {
                    if (response.success) {
                                                        this.router.navigate(['/crm-page']);

                        this.isSubmitting = false;
                        this.contactForm.reset();
                        this.toastr.success(
                            response.message ||
                                'Contact Added successfully',
                            'Success'
                        );
                        console.log('✅ Contact Added successfully');
                    } else {
                        this.isSubmitting = false;

                        this.toastr.error(
                            response.message || 'Failed to Add Contact.',
                            'Error'
                        );
                        console.error('❌ add failed:', response.message);
                    }
                },
                error: (error) => {
                    this.isSubmitting = false;

                    this.toastr.error(
                        error?.error?.message || 'Something went wrong.',
                        'Error'
                    );

                    console.error('❌ API error:', error);
                },
            });
        }
    }

    loadContactDetails(id: any) {
        this.contactService.getContactById(id).subscribe({
            next: (response) => {
                if (response.success) {
                    const contact = response.contact;

                    // ✅ Patch form values
                    this.contactForm.patchValue({
                        // contact_id: contact.unique_id,
                        // school_name: contact?.school?.id || null,
                        contact_name: contact.contact_name,
                        title: contact?.title || '',
                        company_name: contact?.company_name || '',
                        designation: contact?.designation || '',
                        email: contact.email,
                        phone: contact.phone,
                        courses: Array.isArray(contact?.courses)
                            ? contact.courses.map((c: any) => c?.id ?? c)
                            : contact?.courses?.id || [],
                        productCategory: this.getProductCategoryFromCourses(
                            contact?.courses
                        ),
                        status: contact.status,
                        lead_source: contact.lead_source,
                        contact_owner: Array.isArray(contact?.contact_owner)
                            ? contact.contact_owner.map(
                                  (owner: any) => owner?.id ?? owner,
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
                        // campaign_id: contact?.campaign?.id || contact?.campaign_id || null,

                    });
                    this.applyCurrentUserOwnerIfNeeded();
                    this.onStateChange(contact?.state || '', true);

                    this.loadVariantsForSelectedProduct(true);
                } else {
                    console.error('❌ Contact not found.:');

                    // this.toastr.error('Contact not found.', 'Error');
                }
            },
            error: (err) => {
                console.error('❌ Error loading contact:', err);
                // this.toastr.error('Failed to load contact details.', 'Error');
            },
        });
    }

    onProductChange(product: string): void {
        this.contactForm.patchValue({ productCategory: product });
        this.loadVariantsForSelectedProduct();
    }

    private loadVariantsForSelectedProduct(
        preserveSelection: boolean = false
    ): void {
        const selectedProduct = this.contactForm.get('productCategory')?.value;

        if (!selectedProduct) {
            this.courses = [];
            if (!preserveSelection) {
                this.contactForm.patchValue({ courses: [] });
            }
            return;
        }

        let params = new HttpParams();
        params = params.set('category', selectedProduct);

        this.courseService.getCourse(this.page, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.courses = response.data?.services || [];
                    if (!preserveSelection) {
                        this.contactForm.patchValue({ courses: [] });
                    }
                } else {
                    // this.toastr.error('Failed to load users', 'Failed');
                    console.error('Failed to load courses:', response?.message);
                    this.courses = [];
                }
            },
            error: (error) => {
                console.error('API error:', error);
                this.courses = [];
            },
        });
    }

    private getUserList(): void {
        this.usersService.getActiveUsers(this.page).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.users = response.data?.users || [];
                } else {
                    // this.toastr.error('Failed to load users', 'Failed');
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

        this.contactForm?.patchValue(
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

    private getCampaignList(): void {
        let params = new HttpParams();
        this.campaignService.getCampaignList(this.page, params).subscribe({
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
    onCancel(): void {
        this.router.navigate(['/crm-page']);
    }

    private getSchoolList(): void {
        let params = new HttpParams();

        params = params.set('status', true);

        this.schoolService.getSchool(this.page, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.school = response.data?.school || [];
                } else {
                    // this.toastr.error('Failed to load users', 'Failed');
                    console.error('Failed to load school:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }

    private getProductCategoryFromCourses(courses: any): string {
        if (Array.isArray(courses) && courses.length > 0) {
            return courses[0]?.category || '';
        }

        return courses?.category || '';
    }
}
