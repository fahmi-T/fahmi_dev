import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser, NgIf } from '@angular/common';
import {
    FormBuilder,
    FormGroup,
    FormsModule,
    ReactiveFormsModule,
    Validators,
} from '@angular/forms';
import { HttpParams } from '@angular/common/http';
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
import { NgxEditorModule, Editor, Toolbar } from 'ngx-editor';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import { ToastrService } from 'ngx-toastr';
import { CourseService } from '../../../services/course.service';

@Component({
    selector: 'app-l-create-course',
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
        NgIf,
        CommonModule,
    ],
    templateUrl: './l-create-course.component.html',
    styleUrl: './l-create-course.component.scss',
})
export class LCreateCourseComponent {
    users: any;
    page: number = 1;
    courseForm!: FormGroup;
    courseId: string | null = null; // 👈 Store the ID here
    editMode: boolean = false;
    isSubmitting = false;
    masterProducts: MasterProductOption[] = [];

    constructor(
        @Inject(PLATFORM_ID) private platformId: Object,
        public themeService: CustomizerSettingsService,
        private toastr: ToastrService,
        private route: ActivatedRoute,
        private fb: FormBuilder,
        private courseService: CourseService,
        private router: Router
    ) {}

    // Text Editor
    editor!: Editor | null; // Make it nullable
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

    ngOnInit(): void {
        if (isPlatformBrowser(this.platformId)) {
            // Initialize the editor only in the browser
            this.editor = new Editor();
        }

        this.getMasterProducts();

        // ✅ Get ID from query params
        this.route.queryParams.subscribe((params) => {
            this.courseId = params['course_id'] || null;

            console.log('📌 Received courseId ID:', this.courseId);

            if (this.courseId) {
                this.editMode = true;
                this.loadCourse(this.courseId);
            }
        });

        this.initializeCourseForm();
    }

    ngOnDestroy(): void {
        if (isPlatformBrowser(this.platformId) && this.editor) {
            this.editor.destroy();
        }
    }

    // File Uploader
    public multiple: boolean = false;

    initializeCourseForm() {
        this.courseForm = this.fb.group({
            service_name: ['', Validators.required],
            product_code: [''],
            description: [''],
            price: ['', Validators.required],
            tax: ['', Validators.required],
            spec: [''],
            master_id: ['', Validators.required],
            note: [''],
            status: [true, Validators.required],
        });
    }

    private getMasterProducts(): void {
        const params = new HttpParams().set('status', 'true');

        this.courseService.getMasterProducts(1, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.masterProducts = response.data?.master_products || [];
                } else {
                    console.error('Failed to load master products:', response?.message);
                }
            },
            error: (error) => {
                console.error('Master product API error:', error);
            },
        });
    }

    loadCourse(id: any) {
        this.courseService.getCoursedById(id).subscribe({
            next: (response) => {
                if (response.success) {
                    const service = response.service;

                    // ✅ Patch form values
                    this.courseForm.patchValue({
                        service_name: service?.service_name,
                        product_code: service?.product_code,
                        description: service?.description,
                        price: service?.price,
                        tax: service?.tax,
                        spec: service?.spec,
                        master_id: service?.master_product?.id || '',
                        note: service?.note,
                        status: service?.status,
                    });
                } else {
                    this.toastr.error(
                        response.message || 'Product not found.',
                        'Error'
                    );
                }
            },
            error: (err) => {
                console.error('❌ Error loading Product:', err);
                this.toastr.error(
                    err?.error?.message || 'Failed to load Product details.',
                    'Error'
                );
            },
        });
    }

    createCourse(): void {
        Object.keys(this.courseForm.controls).forEach((key) => {
            console.log(key, this.courseForm.get(key)?.value);
        });
        if (this.courseForm.invalid) {
            console.log('********Product form not vlaid*******');

            this.courseForm.markAllAsTouched();
            return;
        }
        this.isSubmitting = true;

        const payload = this.buildServicePayload();

        if (this.editMode) {
            this.courseService.updateCourse(payload, this.courseId).subscribe({
                next: (response) => {
                    if (response.success) {
                        this.isSubmitting = false;
                        this.toastr.success(
                            response.message || 'Product Updated successfully',
                            'Success'
                        );
                        console.log('✅ Product Updated successfully');
                    } else {
                        this.isSubmitting = false;

                        this.toastr.error(
                            response.message || 'Failed to Update Product.',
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
            this.courseService.createCourse(payload).subscribe({
                next: (response) => {
                    if (response.success) {
                        this.router.navigate(['/lms-page']);

                        this.isSubmitting = false;
                        this.courseForm.reset();
                        this.toastr.success(
                            response.message || 'Product Added successfully',
                            'Success'
                        );
                        console.log('✅ Product Added successfully');
                    } else {
                        this.isSubmitting = false;

                        this.toastr.error(
                            response.message || 'Failed to Add Product.',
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

    private buildServicePayload() {
        const value = this.courseForm.value;

        return {
            service_name: value.service_name || '',
            description: value.description || '',
            price: String(value.price ?? ''),
            product_code: value.product_code || '',
            tax: String(value.tax ?? ''),
            spec: value.spec || '',
            master_id: String(value.master_id ?? ''),
            note: value.note || '',
            status: value.status,
        };
    }
}

interface MasterProductOption {
    id: string;
    name: string;
}
