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
import { ToastrService } from 'ngx-toastr';
import { CommonModule, isPlatformBrowser, NgIf } from '@angular/common';
import { ContactService } from '../../../services/contact.service';
import { LeadsService } from '../../../services/lead.service';
import { CountryCode, LeadStatus } from '../../../services/enums';
import { UsersService } from '../../../services/users.service';
import { HttpParams } from '@angular/common/http';
import { CourseService } from '../../../services/course.service';
import { CampaignService } from '../../../services/campaign.service';
import { LeadSourceSelectComponent } from '../../../shared/lead-source-select/lead-source-select.component';
import {
    LEAD_STATUS_OPTIONS,
    LEAD_LOST_REASON_OPTIONS,
    INSTITUTE_TYPE_OPTIONS,
    TITLE_OPTIONS,
    PRODUCT_OPTIONS,
} from '../../../shared/crm-field-options';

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
    // File Uploader
    public multiple: boolean = false;
    taskCreated: boolean = false;
    contactId: string | null = null; // 👈 Store the ID here
    leadId: string | null = null; // 👈 Store the ID here

    leadFromContactMode: boolean = false;
    leadForm!: FormGroup;
    isSubmitting = false;
    editMode: boolean = false;
    selectedFile: File | null = null;
    page: number = 1;
    user_type: any;
    users: any;
    courses: any;
    campaigns: any;
    productOptions = PRODUCT_OPTIONS;
    titleOptions = TITLE_OPTIONS;
    instituteTypeOptions = INSTITUTE_TYPE_OPTIONS;
    leadStatusOptions = LEAD_STATUS_OPTIONS;
    leadLostReasonOptions = LEAD_LOST_REASON_OPTIONS;

        countryCodes = Object.entries(CountryCode).map(([key, value]) => ({
    name: key.replace(/_/g, ' '), // e.g. UNITED_STATES → "UNITED STATES"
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
        @Inject(PLATFORM_ID) private platformId: object
    ) {}

    ngOnInit(): void {
        this.initializeleadForm();
        this.watchLeadStatus();

        const isBrowser = isPlatformBrowser(this.platformId);

        if (isBrowser) {
            this.user_type = localStorage.getItem('user_type');
            this.getUserList();
            this.getCampaignList();
        }
        // ✅ Get ID from query params
        this.route.queryParams.subscribe((params) => {
            this.contactId = params['contact_id'] || null;
            this.leadId = params['lead_id'] || null;

            console.log('📌 Received Contact ID:', this.contactId);
            console.log('📌 Received Lead ID:', this.leadId);

            // If we have an ID, it’s an edit — fetch contact details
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

    initializeleadForm() {
        this.leadForm = this.fb.group({
            // contact_id: ['', Validators.required],
            customer_name: ['', Validators.required],
            title: [''],
            company_name: [''],
            designation: [''],
            lead_value: [''],
            email: [''],
            phone: ['', Validators.required],
            pincode: ['', Validators.required],
            productCategory: [''],
            courses: [[]],
            status: ['', Validators.required],
            lost_reason: [''],
            lead_source: ['', Validators.required],
            created_date: [''],
            assign_to: [[], Validators.required],
            code: [''],
            user_location: [''],
            institute_type: [''],
            remarks: [''],
            // campaign_id: [''],

        });
    }

    loadContactDetails(id: any) {
        this.contactService.getContactById(id).subscribe({
            next: (response) => {
                if (response.success) {
                    const contact = response?.contact;

                    // ✅ Patch form values
                    this.leadForm.patchValue({
                        contact_id: contact?.unique_id,
                        customer_name: contact?.contact_name,
                        title: contact?.title || '',
                        company_name: contact?.company_name || '',
                        designation: contact?.designation || '',
                        lead_value: contact?.lead_value || '',
                        email: contact?.email,
                        phone: contact?.phone,
                        courses: Array.isArray(contact?.courses)
                            ? contact.courses.map((c: any) => c?.id ?? c)
                            : contact?.courses?.id || [],
                        productCategory: this.getProductCategoryFromCourses(
                            contact?.courses
                        ),
                        // status: contact?.status,
                        lead_source: contact?.lead_source,
                        assign_to: Array.isArray(contact?.contact_owner)
                            ? contact.contact_owner.map(
                                  (owner: any) => owner?.id ?? owner,
                              )
                            : contact?.contact_owner?.id
                              ? [contact.contact_owner.id]
                              : contact?.contact_owner
                                ? [contact.contact_owner]
                                : [],
                        code: contact?.code || '',
                        user_location: contact?.user_location || '',
                        institute_type: contact?.institute_type || '',
                        remarks: contact?.remarks || '',
                        // campaign_id: contact?.campaign?.id || contact?.campaign_id || null,

                    });

                    this.loadVariantsForSelectedProduct(true);
                } else {
                    console.log('Lead not found.');
                    // this.toastr.error('Lead not found.', 'Error');
                }
            },
            error: (err) => {
                console.error('❌ Error loading contact:', err);
                // this.toastr.error('Failed to load contact details.', 'Error');
            },
        });
    }

    loadLeadDetails(id: any) {
        this.leadsService.getLeadById(id).subscribe({
            next: (response) => {
                if (response.success) {
                    const leads = response.leads;

                    // ✅ Patch form values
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
                        courses: Array.isArray(leads?.courses)
                            ? leads.courses.map((c: any) => c?.id ?? c)
                            : leads?.courses?.id || [],
                        productCategory: this.getProductCategoryFromCourses(
                            leads?.courses
                        ),
                        status: leads?.status,
                        lost_reason: leads?.lost_reason || leads?.lostReason || leads?.loss_reason || '',
                        lead_source: leads?.lead_source,
                        created_date: leads?.created_date,
                        code: leads.code || '',
                        user_location: leads?.user_location || '',
                        institute_type: leads?.institute_type || '',
                        remarks: leads?.remarks || '',
                        // campaign_id: leads?.campaign?.id || leads?.campaign_id || null,
                        assign_to: Array.isArray(leads?.assign_to)
                            ? leads.assign_to.map(
                                  (owner: any) => owner?.id ?? owner,
                              )
                            : leads?.assign_to?.id
                              ? [leads.assign_to.id]
                              : leads?.assign_to
                                ? [leads.assign_to]
                                : [],
                    });

                    this.loadVariantsForSelectedProduct(true);
                } else {
                    this.toastr.error(
                        response?.message || 'Lead not found.',
                        'Error'
                    );
                }
            },
            error: (err) => {
                console.error('❌ Error loading Lead:', err);
                this.toastr.error(
                    err?.error?.message || 'Failed to load Lead details.',
                    'Error'
                );
            },
        });
    }

    createLead(): void {
        Object.keys(this.leadForm.controls).forEach((key) => {
            console.log(key, this.leadForm.get(key)?.value);
        });
        if (this.leadForm.invalid) {
            console.log('********lead form not vlaid*******');

            this.leadForm.markAllAsTouched();
            return;
        }
        this.isSubmitting = true;

        const formData = new FormData();
        const formValue = this.leadForm.getRawValue();
        if (formValue.status !== LeadStatus.LOST) {
            formValue.lost_reason = '';
        }
        Object.keys(formValue).forEach((key) => {
            const value = (formValue as any)[key];
            if (key === 'productCategory') {
                return;
            }
            if (
                (key === 'courses' || key === 'assign_to') &&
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
            this.leadsService.updateLead(formData, this.leadId).subscribe({
                next: (response) => {
                    if (response.success) {
                        this.isSubmitting = false;
                        this.toastr.success(
                            response.message || 'Lead Updated successfully',
                            'Success'
                        );
                        console.log('✅ Lead Updated successfully');
                    } else {
                        this.isSubmitting = false;

                        this.toastr.error(
                            response.message || 'Failed to Update Lead.',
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
            if (this.contactId) {
                formData.append('contact', this.contactId);
            }
            this.leadsService.createLead(formData).subscribe({
                next: (response) => {
                    if (response.success) {
                        this.isSubmitting = false;
                        this.leadForm.reset();
                        this.toastr.success(
                            response.message || 'Lead Added successfully',
                            'Success'
                        );
                                                                                this.router.navigate(['/crm-page/leads']);

                        console.log('✅ Lead Added successfully');
                    } else {
                        this.isSubmitting = false;

                        this.toastr.error(
                            response.message || 'Failed to Add Lead.',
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

    onProductChange(product: string): void {
        this.leadForm.patchValue({ productCategory: product });
        this.loadVariantsForSelectedProduct();
    }

    isLeadLost(): boolean {
        return this.leadForm?.get('status')?.value === LeadStatus.LOST;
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

    private loadVariantsForSelectedProduct(
        preserveSelection: boolean = false
    ): void {
        const selectedProduct = this.leadForm.get('productCategory')?.value;

        if (!selectedProduct) {
            this.courses = [];
            if (!preserveSelection) {
                this.leadForm.patchValue({ courses: [] });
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
                        this.leadForm.patchValue({ courses: [] });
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
        this.router.navigate(['/crm-page/leads']);
    }

    private getProductCategoryFromCourses(courses: any): string {
        if (Array.isArray(courses) && courses.length > 0) {
            return courses[0]?.category || '';
        }

        return courses?.category || '';
    }
}
