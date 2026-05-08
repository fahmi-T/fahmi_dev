import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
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
    CUSTOMER_KIND_OPTIONS,
    CUSTOMER_TYPE_OPTIONS,
    INSTITUTE_TYPE_OPTIONS,
    TITLE_OPTIONS,
    PRODUCT_OPTIONS,
} from '../../../shared/crm-field-options';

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
    courses: any;
    campaigns: any;
    users: any;
    page: number = 1;
    user_type: any;
    productOptions = PRODUCT_OPTIONS;
    titleOptions = TITLE_OPTIONS;
    instituteTypeOptions = INSTITUTE_TYPE_OPTIONS;
    customerTypeOptions = CUSTOMER_TYPE_OPTIONS;
    customerKindOptions = CUSTOMER_KIND_OPTIONS;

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
    ) {}

    ngOnInit(): void {
        this.initializeForm();

        const isBrowser = isPlatformBrowser(this.platformId);

        if (isBrowser) {
            this.user_type = localStorage.getItem('user_type');
            this.getCampaignList();
            this.getUserList();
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
            firstName: ['', Validators.required],
            // lastName: ['', Validators.required],
            title: ['', Validators.required],
            company_name: ['', Validators.required],
            designation: ['', Validators.required],
            lead_value: ['', Validators.required],
            phone: ['', Validators.required],
            pincode: ['', Validators.required],
            whatsappNumber: ['', Validators.required],
            email: [''],
            address: [''],
            productCategory: ['', Validators.required],
            courses: [[], Validators.required],
            // otherStatus: ['', Validators.required],
            code: ['', Validators.required],
            user_location: ['', Validators.required],
            institute_type: ['', Validators.required],
            customer_type: ['', Validators.required],
            remarks: ['', Validators.required],
            // campaign_id: [''],
            contact_owner: [[], Validators.required],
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
                        courses: Array.isArray(student?.courses)
                            ? student.courses.map((c: any) => c?.id ?? c)
                            : student?.courses?.id || [],
                        productCategory: this.getProductCategoryFromCourses(
                            student?.courses
                        ),
                        // otherStatus: student.otherStatus || '',
                        code: student?.code || '',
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

                    // Set editor content
                    this.editorContent = student.notes || '';
                    this.loadVariantsForSelectedProduct(true);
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
                        courses: Array.isArray(lead?.courses)
                            ? lead.courses.map((c: any) => c?.id ?? c)
                            : lead?.courses?.id || [],
                        productCategory: this.getProductCategoryFromCourses(
                            lead?.courses
                        ),
                        code: lead?.code || '',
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

                    this.loadVariantsForSelectedProduct(true);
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
        if (this.studentForm.valid) {
            console.log('✅ Form Submitted:', this.studentForm.value);

            const formData = new FormData();

            const formValue = this.studentForm.getRawValue();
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

            if (this.studentImage)
                formData.append('studentImage', this.studentImage);

            if (this.idProof) formData.append('idProof', this.idProof);

            if (this.certificate)
                formData.append('certificate', this.certificate);

            if (this.editMode) {
                this.studentService
                    .updateStudent(formData, this.studentId)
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
                this.studentService.createStudent(formData).subscribe({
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

    private markFormGroupTouched(): void {
        Object.keys(this.studentForm.controls).forEach((key) => {
            const control = this.studentForm.get(key);
            control?.markAsTouched();
        });
    }

    onProductChange(product: string): void {
        this.studentForm.patchValue({ productCategory: product });
        this.loadVariantsForSelectedProduct();
    }

    private loadVariantsForSelectedProduct(
        preserveSelection: boolean = false
    ): void {
        const selectedProduct = this.studentForm.get('productCategory')?.value;

        if (!selectedProduct) {
            this.courses = [];
            if (!preserveSelection) {
                this.studentForm.patchValue({ courses: [] });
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
                        this.studentForm.patchValue({ courses: [] });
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

    private getProductCategoryFromCourses(courses: any): string {
        if (Array.isArray(courses) && courses.length > 0) {
            return courses[0]?.category || '';
        }

        return courses?.category || '';
    }
}
