import {
    Component,
    Inject,
    Input,
    PLATFORM_ID,
    TemplateRef,
    ViewChild,
    ElementRef,
} from '@angular/core';
import { CommonModule, isPlatformBrowser, NgIf } from '@angular/common';
import {
    FormsModule,
    ReactiveFormsModule,
    FormGroup,
    FormBuilder,
    Validators,
    FormArray,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FileUploadModule } from '@iplab/ngx-file-upload';
import { NgxEditorModule, Editor, Toolbar } from 'ngx-editor';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import { NgxMaterialTimepickerModule } from 'ngx-material-timepicker';
import { Router } from '@angular/router';
import { TaskService } from '../../../services/task.service';
import { UsersService } from '../../../services/users.service';
import { HttpParams, HttpClient } from '@angular/common/http';
import { MatDividerModule } from '@angular/material/divider';
import { TaskActivity } from '../../../services/enums';
import { ToastrService } from 'ngx-toastr';
import {
    MatDialog,
    MatDialogModule,
    MatDialogRef,
} from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SelectionModel } from '@angular/cdk/collections';
import { SchoolService } from '../../../services/school.service';
import { LeadsService } from '../../../services/lead.service';
import { StudentService } from '../../../services/student.services';
import { lastValueFrom } from 'rxjs';
import { GoogleMap, GoogleMapsModule } from '@angular/google-maps';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
    ACTIVE_INACTIVE_OPTIONS,
    TASK_CALL_STATUS_OPTIONS,
    TASK_COMMUNICATION_TYPE_OPTIONS,
    TASK_CUSTOMER_RESPONSE_OPTIONS,
    TASK_INTEREST_LEVEL_OPTIONS,
    TASK_PRIORITY_OPTIONS,
} from '../../../shared/crm-field-options';
import { trimmedRequiredValidator } from '../../../shared/crm-form-validators';

@Component({
    selector: 'app-hd-create-ticket',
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
        NgxMaterialTimepickerModule,
        NgxEditorModule,
        NgIf,
        CommonModule,
        MatDividerModule,
        MatDialogModule,
        MatIcon,

        MatTableModule,
        MatPaginatorModule,

        MatCheckboxModule,
        MatTooltipModule,
        GoogleMapsModule,
        MatProgressSpinnerModule,
    ],
    templateUrl: './hd-create-ticket.component.html',
    styleUrls: ['./hd-create-ticket.component.scss'],
})
export class HdCreateTicketComponent {
    // Check-in table
    checkinDisplayedColumns: string[] = [
        'date',
        'checkin_time',
        'checkout_time',
        'checkin_location',
        'checkout_location',
        'collected_data',
        'image_url',
    ];
    checkinDataSource = new MatTableDataSource<any>([]);
    private checkinImageCache = new Map<string, string>();
    private checkinImageUrls: string[] = [];

    // Text Editor
    editor!: Editor | null;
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

    ELEMENT_DATA: PeriodicElement[] = [];

    displayedColumns: string[] = [
        'calling_date',
        'next_call_date',

        'communication_type',
        'call_status',
        'student_response',
        'interest_level',
        'comments',

        'action',
    ];

    dataSource = new MatTableDataSource<PeriodicElement>(this.ELEMENT_DATA);
    selection = new SelectionModel<PeriodicElement>(true, []);

    @ViewChild(MatPaginator) paginator!: MatPaginator;
    progress: number = 0;
    @ViewChild('checkinPaginator') checkinPaginator!: MatPaginator;
    isCheckedIn: boolean = false;

    ngAfterViewInit() {
        this.dataSource.paginator = this.paginator;
        if (this.checkinPaginator)
            this.checkinDataSource.paginator = this.checkinPaginator;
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
            row.interest_level + 1
        }`;
    }

    // Search Filter
    applyFilter(event: Event) {
        const filterValue = (event.target as HTMLInputElement).value;
        this.dataSource.filter = filterValue.trim().toLowerCase();
    }

    // File Uploader
    public multiple: boolean = false;

    // Task Form
    taskForm!: FormGroup;
    expenceForm!: FormGroup;
    studentForm!: FormGroup;

    isSubmitting = false;
    users: any;
    customers: any[] = [];
    leads: any[] = [];
    searchFieldCustomer: string = '';
    taskSchool: any;
    contactCount: any;
    leadId: string | null = null; // 👈 Store the ID here
    locationPermission: 'granted' | 'denied' | 'prompt' | null = null;

    page: number = 1;
    TaskActivity = TaskActivity;
    taskActivityValues = Object.values(TaskActivity);
    taskId: string | null = null; // 👈 Store the ID here
    editMode: boolean = false;
    user_type: string | null = null;
    currentUserId: string | null = null;
    taskPriorityOptions = TASK_PRIORITY_OPTIONS;
    activeInactiveOptions = ACTIVE_INACTIVE_OPTIONS;
    taskCommunicationTypeOptions = TASK_COMMUNICATION_TYPE_OPTIONS;
    taskCallStatusOptions = TASK_CALL_STATUS_OPTIONS;
    taskCustomerResponseOptions = TASK_CUSTOMER_RESPONSE_OPTIONS;
    taskInterestLevelOptions = TASK_INTEREST_LEVEL_OPTIONS;
    taskData: any;
    dialogRef!: MatDialogRef<any>; // store reference
    dialogRef_Students!: MatDialogRef<any>; // store reference
    dialogRefCheckout!: MatDialogRef<any>; // checkout dialog reference
    expandedElement: any | null = null;
    editLogId: any = null;
    selectedTaskLog: any = null;
    checkoutForm!: FormGroup;
    checkoutImageFile: File | null = null;


    @ViewChild(GoogleMap, { static: false }) map!: GoogleMap;
    @ViewChild('checkoutDialog') checkoutDialog!: TemplateRef<any>;
    @ViewChild('checkoutImageInput')
    checkoutImageInput!: ElementRef<HTMLInputElement>;

    checkoutImagePreview: string | null = null;

    @ViewChild('taskDialog') taskDialog!: TemplateRef<any>;
    @ViewChild('taskDialog_student') taskDialog_student!: TemplateRef<any>;
    @ViewChild('confirmDialog') confirmDialog!: TemplateRef<any>;
    @ViewChild('taskLogViewDialog') taskLogViewDialog!: TemplateRef<any>;
    @ViewChild('locationDialog') locationDialog!: TemplateRef<any>;
    @ViewChild('imagePreview') imagePreview!: TemplateRef<any>;

    constructor(
        @Inject(PLATFORM_ID) private platformId: Object,
        public themeService: CustomizerSettingsService,
        private taskService: TaskService,
        private router: Router,
        private formBuilder: FormBuilder,
        private usersService: UsersService,
        private toastr: ToastrService,
        private route: ActivatedRoute,
        private dialog: MatDialog,
        private schoolService: SchoolService,
        private leadsService: LeadsService,
        private studentService: StudentService,
        private http: HttpClient
    ) {
        this.initializeForm();
        this.initializeExpenceForm();
    }

    ngOnInit(): void {
        if (isPlatformBrowser(this.platformId)) {
            this.user_type = localStorage.getItem('user_type');
            this.currentUserId = this.getStoredProfileId();
            this.applyCurrentUserAssigneeIfNeeded();
        }

        //  this.getExpenceList();
        this.getLeadList();

        this.getUserList();
        // this.getSchoolList();

        this.route.queryParams.subscribe((params) => {
            this.taskId = params['task_id'] || null;
            this.leadId = params['lead_id'] || null;

            console.log('📌 Received taskId ID:', this.taskId);
            console.log('📌 Received leadId ID:', this.leadId);

            // If we have an ID, it’s an edit — fetch contact details
            if (this.leadId) {
                // this.leadFromContactMode = true;
                this.loadLeadDetails(this.leadId);
            }
            if (this.taskId) {
                this.editMode = true;
                this.loadTaskDetails();
            }
        });
        if (isPlatformBrowser(this.platformId)) {
            // Initialize the editor only in the browser
            this.editor = new Editor();
        }

    }

    ngOnDestroy(): void {
        if (isPlatformBrowser(this.platformId) && this.editor) {
            this.editor.destroy();
        }
        for (const url of this.checkinImageUrls) {
            try {
                URL.revokeObjectURL(url);
            } catch (err) {
                /* ignore */
            }
        }
    }

    private initializeForm(): void {
        this.taskForm = this.formBuilder.group({
            target_ref: [''],
            task_title: ['', [trimmedRequiredValidator(), Validators.minLength(3)]],
            // activity: [[]],
            priority: ['', Validators.required],
            assigned_to: [[], Validators.required],
            due_date: ['', Validators.required],
            due_time: [''],
            note: [''],
            taskImage: [''],
            lead_id: [''],
            contact_id: [''],
            customer_id: [''],
            // location: [''],
            // school_name: [[]],
            // school_name_edit: [''],
        });
    }

    onSubmit(): void {
        this.applyCurrentUserAssigneeIfNeeded();

        if (this.taskForm.valid && !this.isSubmitting) {
            this.isSubmitting = true;
            this.syncTargetIds();

            // Format date for MySQL database (YYYY-MM-DD format)
            const dueDate = new Date(this.taskForm.value.due_date);
            const formattedDate = dueDate.toISOString().split('T')[0]; // Gets YYYY-MM-DD format

            // Create FormData for file uploads
            const formData = new FormData();
            const { target_ref, ...formValues } =
                this.taskForm.getRawValue();
            Object.keys(formValues).forEach((key) => {
                const value = (formValues as any)[key];
                if (key === 'assigned_to' && Array.isArray(value)) {
                    value.forEach((v: any) => formData.append(key, v));
                    return;
                }
                formData.append(key, value);
            });

            // Handle file uploads
            const taskImage = this.taskForm.value.taskImage;

            if (taskImage) {
                formData.append('contact_img', taskImage);
            }

            if (this.editMode) {
                this.taskService.updateTask(formData, this.taskId).subscribe({
                    next: (response) => {
                        if (response.success) {
                            this.loadTaskDetails();
                            this.isSubmitting = false;
                            this.toastr.success(
                                response.message || 'Task Updated successfully',
                                'Success'
                            );
                            console.log('✅ Task Updated successfully');
                        } else {
                            this.isSubmitting = false;

                            this.toastr.error(
                                response.message || 'Failed to Update Task.',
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
                this.taskService.createTask(formData).subscribe({
                    next: (response) => {
                        if (response.success) {
                            console.log('Task created successfully:', response);

                            this.router.navigate(['/task']);
                            this.isSubmitting = false;
                        } else {
                            this.isSubmitting = false;

                            this.toastr.error(
                                response.message || 'Failed to Create Task.',
                                'Error'
                            );
                            console.error('❌ add failed:', response.message);
                        }
                    },
                    error: (error) => {
                        console.error('Error creating task:', error);
                        this.isSubmitting = false;

                        // Handle authentication errors
                                            this.toastr.error(
                                                error?.error?.message ||
                                                    'Something went wrong.',
                                                'Error'
                                            );

                        // You can add other error handling/notification here
                    },
                });
            }
        } else {
            // Mark all fields as touched to show validation errors
            this.markFormGroupTouched();
        }
    }

    onCancel(): void {
        this.router.navigate(['/task']);
    }

    private markFormGroupTouched(): void {
        Object.keys(this.taskForm.controls).forEach((key) => {
            const control = this.taskForm.get(key);
            control?.markAsTouched();
        });
    }

    // Getter methods for easy access to form controls in template
    get task_title() {
        return this.taskForm.get('task_title');
    }
    get task_type() {
        return this.taskForm.get('task_type');
    }
    get contact_id() {
        return this.taskForm.get('contact_id');
    }
    get priority() {
        return this.taskForm.get('priority');
    }
    get assigned_to() {
        return this.taskForm.get('assigned_to');
    }
    get due_date() {
        return this.taskForm.get('due_date');
    }
    get lead_id() {
        return this.taskForm.get('lead_id');
    }
    get target_ref() {
        return this.taskForm.get('target_ref');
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

    private getLeadList(search?:any): void {
        let params = new HttpParams();

        // params = params.set('status', true);

        
        if (search) {
            params = params.set('search', search);
        }

        this.leadsService.getLead(this.page, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.leads = response.data?.leads || [];
                } else {
                    console.error('Failed to load leads:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }

    private getCustomerList(search?: any): void {
        let params = new HttpParams();

        if (search !== undefined && search !== null) {
            params = params.set('search', String(search));
        }

        this.studentService.getStudent(this.page, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.customers = response.data?.customer || [];
                } else {
                    console.error(
                        'Failed to load customers:',
                        response?.message
                    );
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }

    loadTaskDetails() {
        this.taskService.getTaskById(this.taskId).subscribe({
            next: (response) => {
                if (response.success) {
                    this.contactCount = response.contactCount;
                    this.taskData = response.task;
                    const task = response.task;
                    this.isCheckedIn = response.isCheckedIn;
                    const tasklog = response.task.tasklog;
                    this.taskSchool = response.task.school;
                    this.progress =
                        (response.contactCount / task.school?.strength) * 100;
                    this.getLeadList();
                    // ✅ Patch form values
                    this.taskForm.patchValue({
                        task_title: task.task_title,
                        priority: task.priority,
                        assigned_to: this.mapAssigneeIds(task?.assigned_to),
                        due_date: task.due_date,
                        target_ref: task?.lead?.id
                            ? `lead:${task?.lead?.id}`
                            : '',
                        lead_id: task?.lead?.id || '',
                        customer_id: '',
                        note: task.note,
                        taskImage: task.task_image_url,
                        // school_name_edit: task?.school?.id,
                    });

                    this.ELEMENT_DATA = tasklog.map((u: any) => ({
                        id: u.id,

                        calling_date: u.calling_date || 'N/A',
                        next_call_date: u.next_call_date || 'N/A',
                        communication_type: u.communication_type || 'N/A',
                        call_status: u.call_status || '-',
                        comments: u.comments || '-',
                        student_response: u.student_response || '-',
                        interest_level: u.interest_level || '-',
                        status: u?.status ?? true,

                        // action: '', // we will handle icons directly in template
                    }));

                    this.dataSource.data = this.ELEMENT_DATA;

                    this.checkinDataSource.data =
                        response.dailyCheckins?.map((item: any) => {
                            const checkinLat = this.parseCoord(
                                item?.checkin?.latitude
                            );
                            const checkinLng = this.parseCoord(
                                item?.checkin?.longitude
                            );
                            const checkoutLat = this.parseCoord(
                                item?.checkout?.latitude
                            );
                            const checkoutLng = this.parseCoord(
                                item?.checkout?.longitude
                            );

                            return {
                                date: item?.date || '-',
                                checkin_time: item?.checkin?.time || null,
                                checkout_time: item?.checkout?.time || null,
                                checkin_latitude: checkinLat,
                                checkin_longitude: checkinLng,
                                checkout_latitude: checkoutLat,
                                checkout_longitude: checkoutLng,
                                checkin_location:
                                    checkinLat !== null &&
                                    checkinLng !== null
                                        ? `${checkinLat}, ${checkinLng}`
                                        : '-',
                                checkout_location:
                                    checkoutLat !== null &&
                                    checkoutLng !== null
                                        ? `${checkoutLat}, ${checkoutLng}`
                                        : '-',
                                collected_data:
                                    item?.checkout?.collected_data ?? '-',
                                image_url: item?.checkout?.image_url ?? null,
                                image_thumb_url: null,
                            };
                        }) || [];

                    this.prepareCheckinThumbnails();
                } else {
                    console.log('Customer not found.');
                    // this.toastr.error('Customer not found.', 'Error');
                }
            },
            error: (err) => {
                console.error('❌ Error loading contact:', err);
                // this.toastr.error('Failed to load contact details.', 'Error');
            },
        });
    }

    private parseCoord(value: any): number | null {
        if (value === null || value === undefined || value === '') return null;
        const num = Number(value);
        return Number.isFinite(num) ? num : null;
    }

    openLocationDialog(
        latitude: number,
        longitude: number,
        title: string
    ): void {
        if (latitude === null || longitude === null) return;
        this.dialog.open(this.locationDialog, {
            data: { latitude, longitude, title },
            width: '70%',
            maxWidth: '90vw',
        });
    }

    private prepareCheckinThumbnails(): void {
        const rows = this.checkinDataSource.data || [];
        for (const row of rows) {
            const url = row?.image_url;
            if (!url) continue;
            const cached = this.checkinImageCache.get(url);
            if (cached) {
                row.image_thumb_url = cached;
                continue;
            }
            this.loadCheckinThumbnail(url, row);
        }
    }

    private async loadCheckinThumbnail(url: string, row: any): Promise<void> {
        try {
            const blob = await lastValueFrom(
                this.http.get(url, {
                    responseType: 'blob',
                    withCredentials: true,
                })
            );
            const blobUrl = URL.createObjectURL(blob);
            this.checkinImageCache.set(url, blobUrl);
            this.checkinImageUrls.push(blobUrl);
            row.image_thumb_url = blobUrl;
        } catch (err) {
            console.error('Thumbnail fetch failed', err);
            row.image_thumb_url = null;
        }
    }

    createExpence(): void {
        if (this.expenceForm.valid) {
            // Cast your form value to correct type
            const expenses: any[] = this.expenceForm.value.expenses;

            if (this.editLogId) {
                const expense = expenses[0] || {};
                const payload = {
                    ...expense,
                    status: expense?.status ?? true,
                };

                this.isSubmitting = true;

                this.taskService.updateExpence(payload, this.editLogId).subscribe({
                    next: (response) => {
                        if (response.success) {
                            this.loadTaskDetails();
                            this.isSubmitting = false;
                            this.closeDialog();
                            this.toastr.success(
                                response.message ||
                                    'Task log updated successfully',
                                'Success'
                            );
                        } else {
                            this.isSubmitting = false;

                            this.toastr.error(
                                response.message ||
                                    'Failed to update task log.',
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
                return;
            }

            const payload = {
                task_id: this.taskId,
                logs: expenses.map((exp: any) => ({
                    ...exp,
                })),
            };

            console.log('payload', JSON.stringify(payload));

            this.isSubmitting = true;

            this.taskService.createExpence(payload).subscribe({
                next: (response) => {
                    if (response.success) {
                        this.loadTaskDetails();
                        this.isSubmitting = false;
                        this.closeDialog();
                        this.toastr.success(
                            response.message ||
                                'Expence Added successfully',
                            'Success'
                        );
                        console.log('✅ Expence Added successfully');
                    } else {
                        this.isSubmitting = false;

                        this.toastr.error(
                            response.message || 'Failed to Add Expence.',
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
            // Mark all fields as touched to show validation errors
            this.markFormGroupTouched();
        }
    }

    createStudent(): void {
        if (this.studentForm.valid) {
            // Cast your form value to correct type
            const students: Students[] = this.studentForm.value.students;

            const payload = {
                task_id: this.taskId,
                school_id: this.taskSchool.id,
                assigned_to: this.mapAssigneeIds(this.taskData?.assigned_to),

                students: students.map((std: Students) => ({
                    ...std,
                })),
            };

            console.log('payload', JSON.stringify(payload));

            this.isSubmitting = true;

            this.taskService.createBulkContact(payload).subscribe({
                next: (response) => {
                    if (response.success) {
                        this.loadTaskDetails();
                        this.isSubmitting = false;
                        this.closeDialog();
                        this.toastr.success(
                            response.message ||
                                'Customers Added successfully',
                            'Success'
                        );
                        console.log('✅ Customers Added successfully');
                    } else {
                        this.isSubmitting = false;

                        this.toastr.error(
                            response.message || 'Failed to Add Customers.',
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
            // Mark all fields as touched to show validation errors
            this.markFormGroupTouched();
            console.log('*****student form not validates****');
        }
    }

    openDialog() {
        this.initializeExpenceForm();
        this.editLogId = null;
        this.dialogRef = this.dialog.open(this.taskDialog, {
            width: '85%',
            maxWidth: '100vw', // prevents overflow
        });
    }

    openEditLogDialog(element: any) {
        this.initializeExpenceForm();
        this.editLogId = element?.id;
        const expenseGroup = this.expenses.at(0) as FormGroup;
        expenseGroup.patchValue({
            calling_date: element?.calling_date || '',
            communication_type: element?.communication_type || '',
            call_status: element?.call_status || '',
            student_response: element?.student_response || '',
            interest_level: element?.interest_level || '',
            comments: element?.comments || '',
            next_call_date: element?.next_call_date || '',
            status: element?.status ?? true,
        });
        this.dialogRef = this.dialog.open(this.taskDialog, {
            width: '85%',
            maxWidth: '100vw',
        });
    }

    openViewLogDialog(element: any) {
        this.selectedTaskLog = element;
        this.dialogRef = this.dialog.open(this.taskLogViewDialog, {
            width: '720px',
            maxWidth: '95vw',
        });
    }

    openDialog_add_student() {
        this.initializeStudentForm();
        this.dialogRef_Students = this.dialog.open(this.taskDialog_student, {
            width: '40%',
            maxWidth: '100vw', // prevents overflow
        });
    }

    openCheckoutDialog() {
        this.initializeCheckoutForm();
        this.dialogRefCheckout = this.dialog.open(this.checkoutDialog, {
            width: '40%',
            maxWidth: '100vw',
        });
    }

    openConfirmDialog(title: string, message: string) {
        this.dialogRef = this.dialog.open(this.confirmDialog, {
            data: { title, message },
        });

        this.dialogRef.afterClosed().subscribe((result) => {
            if (result) {
                if (title === 'Check In') {
                    this.submitCheck('CHECKIN');
                } else if (title === 'Check Out') {
                    this.submitCheck('CHECKOUT');
                }
            }
        });
    }

    closeDialog() {
        if (this.dialogRef) {
            this.dialogRef.close();
        }
        if (this.dialogRef_Students) {
            this.dialogRef_Students.close();
        }
        if (this.dialogRefCheckout) {
            this.dialogRefCheckout.close();
        }
        this.editLogId = null;
        this.selectedTaskLog = null;
    }

    initializeCheckoutForm(): void {
        this.checkoutForm = this.formBuilder.group({
            collected_data: [''],
            image: [null],
        });
        this.checkoutImageFile = null;
    }

    onCheckoutImageChange(event: Event): void {
        const input = event.target as HTMLInputElement;
        if (input.files && input.files.length > 0) {
            const file = input.files[0];
            this.checkoutImageFile = file;
            this.checkoutForm.patchValue({ image: file });

            const reader = new FileReader();
            reader.onload = () => {
                this.checkoutImagePreview = reader.result as string;
            };
            reader.readAsDataURL(file);
        } else {
            this.checkoutImageFile = null;
            this.checkoutForm.patchValue({ image: null });
            this.checkoutImagePreview = null;
        }
    }

    removeCheckoutImage(): void {
        this.checkoutImageFile = null;
        this.checkoutImagePreview = null;
        this.checkoutForm.patchValue({ image: null });
        if (this.checkoutImageInput && this.checkoutImageInput.nativeElement) {
            this.checkoutImageInput.nativeElement.value = '';
        }
    }

    checkinSubmitting: boolean = false;

    getCurrentPosition(timeout = 5000): Promise<GeolocationPosition | null> {
        return new Promise((resolve) => {
            if (
                !isPlatformBrowser(this.platformId) ||
                !('geolocation' in navigator)
            ) {
                resolve(null);
                return;
            }

            const options: PositionOptions = {
                enableHighAccuracy: true,
                timeout,
                maximumAge: 0,
            };

            navigator.geolocation.getCurrentPosition(
                (pos) => resolve(pos),
                (err) => {
                    console.warn('Geolocation error:', err);
                    resolve(null);
                },
                options
            );
        });
    }

    async submitCheck(type: 'CHECKIN' | 'CHECKOUT', collected_data?: string) {
        if (!this.taskId) {
            this.toastr.error(
                'Missing task id. Cannot perform check-in/out.',
                'Error'
            );
            return;
        }

        this.checkinSubmitting = true;

        let latitude: number | null = null;
        let longitude: number | null = null;

        try {
            let pos = await this.getCurrentPosition(5000);

            if (!pos) {
                console.warn(
                    'Geolocation first attempt failed — retrying with longer timeout'
                );
                pos = await this.getCurrentPosition(10000);
            }

            if (pos) {
                latitude = pos.coords.latitude;
                longitude = pos.coords.longitude;
            } else {
                console.warn('Geolocation unavailable or permission denied');
            }
        } catch (err) {
            console.warn('Error fetching location:', err);
        }

        const fd = new FormData();
        fd.append('type', type);
        fd.append('task_id', String(this.taskId));
        if (latitude !== null) fd.append('latitude', String(latitude));
        if (longitude !== null) fd.append('longitude', String(longitude));
        if (collected_data) fd.append('collected_data', collected_data);

        if (this.checkoutImageFile) {
            fd.append(
                'image',
                this.checkoutImageFile,
                this.checkoutImageFile.name
            );
        }

        console.log('Submitting task check:', {
            type,
            task_id: this.taskId,
            latitude,
            longitude,
            collected_data,
            hasImage: !!this.checkoutImageFile,
        });
        for (const pair of (fd as any).entries()) {
            console.log('FormData entry:', pair[0], pair[1]);
        }

        this.taskService.createTaskCheckin(fd).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.loadTaskDetails();

                    this.toastr.success(
                        response.message || 'Saved.',
                        'Success'
                    );
                    if (type === 'CHECKOUT' && this.dialogRefCheckout) {
                        this.dialogRefCheckout.close();
                    }

                    if (this.dialogRef) this.dialogRef.close();

                    this.resetCheckoutForm();
                } else {
                    this.toastr.error(
                        response?.message || 'Failed to save.',
                        'Error'
                    );
                }
            },
            error: (err) => {
                console.error('Checkin API error:', err);
                this.toastr.error(
                    err?.error?.message ||
                        err?.message ||
                        'Network or server error',
                    'Error'
                );
            },
            complete: () => {
                this.checkinSubmitting = false;
            },
        });
    }

    resetCheckoutForm(): void {
        try {
            this.checkoutForm.reset({ collected_data: '', image: null });
        } catch (err) {
            /* ignore */
        }
        this.removeCheckoutImage();
    }

    // component.ts
    initializeExpenceForm(): void {
        this.expenceForm = this.formBuilder.group({
            expenses: this.formBuilder.array([this.createExpenseGroup()]),
        });
    }

    // component.ts
    initializeStudentForm(): void {
        this.studentForm = this.formBuilder.group({
            students: this.formBuilder.array([this.createStudentGroup()]),
        });

        // 👇 Only track the last student row
        this.students.valueChanges.subscribe((students) => {
            const lastIndex = students.length - 1;
            const lastStudent = students[lastIndex];

            if (lastStudent.student_name && lastStudent.student_phone) {
                this.onStudentFilled(lastIndex, lastStudent);
            }
        });
    }

    onStudentFilled(index: number, student: any) {
        const lastIndex = this.students.length - 1;

        // Only add if the filled row is the last one
        if (index === lastIndex) {
            this.students.push(this.createStudentGroup());
            console.log('✅ New blank row added automatically', index, student);
        }
    }

    createExpenseGroup(): FormGroup {
        return this.formBuilder.group({
            calling_date: [''],
            communication_type: [''],
            call_status: [''],
            student_response: [''],
            interest_level: [''],
            comments: [''],
            next_call_date: [''],
            status: [true],
        });
    }

    createStudentGroup(): FormGroup {
        return this.formBuilder.group({
            student_name: [''],
            student_phone: [''],
        });
    }

    get expenses(): FormArray {
        return this.expenceForm.get('expenses') as FormArray;
    }

    addExpense(): void {
        this.expenses.push(this.createExpenseGroup());
    }

    removeExpense(index: number): void {
        this.expenses.removeAt(index);
    }

    get students(): FormArray {
        return this.studentForm.get('students') as FormArray;
    }

    addStudent(): void {
        this.students.push(this.createStudentGroup());
    }

    removeStudent(index: number): void {
        this.students.removeAt(index);
    }

    private getExpenceList(): void {
        this.taskService.getExpences(this.page).subscribe({
            next: (response) => {
                if (response && response.success) {
                    const contacts = response.data?.expences || [];

                    this.ELEMENT_DATA = contacts.map((u: any) => ({
                        id: u.id,
                        date: u.date || 'N/A',

                        start_point: u.start_point || 'N/A',
                        end_point: u.end_point || 'N/A',
                        kilometer: u.kilometer || 'N/A',

                        food_expence: u.food_expence || '-',
                        total: u.total || '-',

                        // action: '', // we will handle icons directly in template
                    }));

                    this.dataSource.data = this.ELEMENT_DATA;
                } else {
                    // this.toastr.error('Failed to load Contact', 'Failed');
                    console.error('Failed to load contact:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }

    getRemainingSeats(): number {
        if (!this.taskSchool) return 0;
        return Math.max(this.taskSchool.strength - this.contactCount, 0);
    }

    onActivityChange(event: any, select: any) {
        console.log('Selected activities:', event.value);

        const formData = new FormData();
        formData.append('activity', event.value);

        this.taskService.updateTask(formData, this.taskId).subscribe({
            next: (response) => {
                if (response.success) {
                    select.close();
                    this.loadTaskDetails();

                    this.toastr.success(
                        response.message ||
                            'Activity Updated successfully',
                        'Success'
                    );
                    console.log('✅ Activity Updated successfully');
                } else {
                    this.isSubmitting = false;

                    this.toastr.error(
                        response.message || 'Failed to Update Activity.',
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

    // Extract filename from URL
    getImageFilename(url: string): string {
        try {
            const parts = String(url).split('/');
            const last = parts.pop() || 'image.jpg';
            return last.split('?')[0];
        } catch (err) {
            return 'image.jpg';
        }
    }

    // Open a preview dialog after fetching image as a blob using credentials
    async openImagePreview(url: string) {
        if (!url) return;
        try {
            const blob = await lastValueFrom(
                this.http.get(url, {
                    responseType: 'blob',
                    withCredentials: true,
                })
            );
            const blobUrl = URL.createObjectURL(blob);
            const filename = this.getImageFilename(url);
            const dialogRef = this.dialog.open(this.imagePreview, {
                data: { blobUrl, filename },
                width: '80%',
                maxWidth: '90vw',
            });
            dialogRef.afterClosed().subscribe(() => {
                try {
                    URL.revokeObjectURL(blobUrl);
                } catch (e) {
                    /* ignore */
                }
            });
        } catch (err) {
            console.error('Image fetch failed via HttpClient', err);
            this.toastr.error(
                'Could not load preview.',
                'Image load failed'
            );
        }
    }

    // Download via authenticated fetch, falls back to opening URL
    async downloadImage(url: string) {
        try {
            const blob = await lastValueFrom(
                this.http.get(url, {
                    responseType: 'blob',
                    withCredentials: true,
                })
            );
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = this.getImageFilename(url);
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(blobUrl);
        } catch (err) {
            console.error('Download failed via HttpClient', err);
            this.toastr.error(
                'Unable to download file.',
                'Download failed'
            );
        }
    }

    // Used by the preview template
    downloadBlob(blobUrl: string | null | undefined, filename?: string) {
        if (!blobUrl) return;
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename || 'image.jpg';
        document.body.appendChild(a);
        a.click();
        a.remove();
    }

    openBlobInNewTab(blobUrl: string | null | undefined) {
        if (!blobUrl) return;
        window.open(blobUrl, '_blank');
    }

    // Called from template (public) to close preview dialog(s)
    public closeImagePreviewDialog(): void {
        this.dialog.closeAll();
    }

    submitCheckout(): void {
        if (this.checkoutForm.invalid) {
            this.toastr.error('Please fill required fields', 'Error');
            return;
        }

        const collected = this.checkoutForm.get('collected_data')?.value || '';
        this.submitCheck('CHECKOUT', collected);
    }

    onCheckin(): void {
        this.openConfirmDialog(
            'Check In',
            'Are you sure you want to Check In?'
        );
    }

    loadLeadDetails(id: any) {
        this.leadsService.getLeadById(id).subscribe({
            next: (response) => {
                if (response.success) {
                    const leads = response.leads;

                    // ✅ Patch form values
                    this.taskForm.patchValue({
                        target_ref: `lead:${leads.id}`,
                        lead_id: leads.id,

                        assigned_to: this.mapAssigneeIds(leads?.assign_to),
                    });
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
    toggleExpand(element: any) {
        this.expandedElement =
            this.expandedElement === element ? null : element;
    }

    onTargetChange(value: any) {
        this.syncTargetIds(value);
    }



    clearSearchCustomer() {
        this.searchFieldCustomer = '';
        this.getLeadList('');
    }

    searchCustomer() {
                        console.log('school search keyword', this.searchFieldCustomer);


        this.getLeadList(this.searchFieldCustomer);
    }

    private syncTargetIds(targetRef?: any): void {
        const refValue =
            targetRef !== undefined
                ? targetRef
                : this.taskForm.get('target_ref')?.value;

        const parsed = this.parseTargetRef(refValue);
        this.taskForm.patchValue(
            {
                lead_id: '',
                contact_id: '',
                customer_id: '',
            },
            { emitEvent: false }
        );

        if (!parsed) return;

        if (parsed.type === 'lead') {
            this.taskForm.patchValue(
                { lead_id: parsed.id },
                { emitEvent: false }
            );
        } else if (parsed.type === 'contact') {
            this.taskForm.patchValue(
                { contact_id: parsed.id },
                { emitEvent: false }
            );
        } else if (parsed.type === 'customer') {
            this.taskForm.patchValue(
                { customer_id: parsed.id },
                { emitEvent: false }
            );
        }
    }

    private mapAssigneeIds(assignedTo: any): any[] {
        if (Array.isArray(assignedTo)) {
            return assignedTo.map((user: any) => user?.id ?? user);
        }

        if (assignedTo?.id) {
            return [assignedTo.id];
        }

        if (assignedTo !== null && assignedTo !== undefined && assignedTo !== '') {
            return [assignedTo];
        }

        return [];
    }

    getAssignedToDisplay(assignedTo: any): string {
        if (Array.isArray(assignedTo)) {
            const names = assignedTo
                .map((user: any) => this.getAssigneeName(user))
                .filter(Boolean);

            return names.length ? names.join(', ') : 'N/A';
        }

        return this.getAssigneeName(assignedTo) || 'N/A';
    }

    private getAssigneeName(assignee: any): string {
        if (assignee === null || assignee === undefined || assignee === '') {
            return '';
        }

        if (typeof assignee === 'string' || typeof assignee === 'number') {
            return String(assignee);
        }

        return (
            assignee?.name ||
            assignee?.user_name ||
            assignee?.email ||
            ''
        );
    }

    private applyCurrentUserAssigneeIfNeeded(): void {
        if (String(this.user_type || '').trim().toUpperCase() !== 'USER' || !this.currentUserId) {
            return;
        }

        this.taskForm.patchValue(
            { assigned_to: [this.currentUserId] },
            { emitEvent: false }
        );
    }

    private getStoredProfileId(): string | null {
        try {
            const profile = JSON.parse(localStorage.getItem('profile') || 'null');
            return String(
                localStorage.getItem('user_id') ||
                    localStorage.getItem('admin_id') ||
                    profile?.id ||
                    profile?.user?.id ||
                    ''
            ).trim() || null;
        } catch {
            return (
                localStorage.getItem('user_id') ||
                localStorage.getItem('admin_id') ||
                null
            );
        }
    }

    private parseTargetRef(
        value: any
    ): { type: 'lead' | 'contact' | 'customer'; id: string } | null {
        if (value === null || value === undefined || value === '') return null;

        if (typeof value === 'string') {
            const trimmed = value.trim();
            const parts = trimmed.split(':');
            if (parts.length === 2) {
                const type = parts[0] as 'lead' | 'contact' | 'customer';
                const id = parts[1];
                if (type === 'lead' || type === 'contact' || type === 'customer')
                    return { type, id };
            }
            return { type: 'lead', id: trimmed };
        }

        if (typeof value === 'number') {
            return { type: 'lead', id: String(value) };
        }

        if (value?.type && value?.id) {
            const type = value.type as 'lead' | 'contact' | 'customer';
            if (type === 'lead' || type === 'contact' || type === 'customer') {
                return { type, id: String(value.id) };
            }
        }

        return null;
    }

    getCustomerName(customer: any): string {
        const parts = [customer?.firstName, customer?.lastName].filter(Boolean);
        if (parts.length > 0) return parts.join(' ');
        return (
            customer?.customer_name ||
            customer?.contact_name ||
            customer?.name ||
            'Customer'
        );
    }

    
}

interface Students {
    student_name: string;
    student_phone: string;
}

export interface PeriodicElement {
    id: any;
    calling_date: string;
    next_call_date: any;
    communication_type: string;
    call_status: string;
    student_response: string;

    interest_level: string;
    comments: number;
    status?: boolean;

    action: any;
}
