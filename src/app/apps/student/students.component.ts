import { formatDate, NgFor, NgIf } from '@angular/common';
import { Component, TemplateRef, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import { SelectionModel } from '@angular/cdk/collections';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CustomizerSettingsService } from '../../customizer-settings/customizer-settings.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ToastrService } from 'ngx-toastr';
import { StudentService } from '../../services/student.services';
import { environment } from '../../../environments/environment';
import { HttpParams } from '@angular/common/http';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import {
    CUSTOMER_TYPE_OPTIONS,
    INDIA_STATE_DISTRICT_MAP,
    INDIA_STATE_OPTIONS,
    INSTITUTE_TYPE_OPTIONS,
    LEAD_STATUS_FILTER_OPTIONS,
} from '../../shared/crm-field-options';
import { UsersService } from '../../services/users.service';

@Component({
    selector: 'app-students',
    imports: [
        MatCardModule,
        MatMenuModule,
        MatButtonModule,
        RouterLink,
        MatTableModule,
        MatPaginatorModule,
        NgIf,
        MatCheckboxModule,
        MatTooltipModule,
        MatFormFieldModule,
        MatIconModule,
        ReactiveFormsModule,
        MatInputModule,
        MatSelectModule,
        MatDatepickerModule,
        MatNativeDateModule,
        NgFor,
        FormsModule, // ✅ needed for [(ngModel)]
    ],
    templateUrl: './students.component.html',
    styleUrl: './students.component.scss',
})
export class StudentsComponent {
    ELEMENT_DATA: PeriodicElement[] = [];
    readonly statusOptions = LEAD_STATUS_FILTER_OPTIONS;
    readonly instituteTypeOptions = INSTITUTE_TYPE_OPTIONS;
    readonly customerTypeOptions = [{ value: '', label: 'All' }, ...CUSTOMER_TYPE_OPTIONS];
    readonly stateOptions = INDIA_STATE_OPTIONS;
    filteredStateOptions = INDIA_STATE_OPTIONS;
    districtOptions: { value: string; label: string }[] = [];
    filteredDistrictOptions: { value: string; label: string }[] = [];

    link: string = '';
    searchField: string = ''; // Initialize the property
    searchLocationField: string = '';
    selectedStatus: string = '';
    selectedContactOwner: string = '';
    selectedInstituteType: string = '';
    selectedCustomerType: string = '';
    selectedState: string = '';
    selectedDistrict: string = '';
    stateSearchTerm = '';
    districtSearchTerm = '';
    fromDateFilter: Date | null = null;
    toDateFilter: Date | null = null;

    page: number = 1;
    pageSize: number = 20;
    totalRecords: number = 0;
    students: any;
    users: any;
    user_type: any;
    isAdmin: boolean = false;

        @ViewChild('confirmDialog') confirmDialog!: TemplateRef<any>;
    dialogRef!: MatDialogRef<any>;
    selectedId: any;

    displayedColumns: string[] = [
        // 'select',
        // 'studentID',
        'sr',
        'name',
        'email',
        'phone',
        'location',
        'createdDate',
        'courses',
        'contact_owner',
        'action',
    ];
    dataSource = new MatTableDataSource<PeriodicElement>(this.ELEMENT_DATA);
    selection = new SelectionModel<PeriodicElement>(true, []);

    @ViewChild(MatPaginator) paginator!: MatPaginator;

    constructor(
        public themeService: CustomizerSettingsService,
        private snackBar: MatSnackBar,
        private toastr: ToastrService,
        private studentService: StudentService,
        private router: Router,
                private dialog: MatDialog,
        private usersService: UsersService

    ) {}

    ngOnInit(): void {
        this.loadCurrentUserType();
        this.getStudentList();
        this.getUserList();
    }

    ngAfterViewInit() {
        // listen to paginator changes
        console.log('**********page changed**********');
        this.paginator.page.subscribe((event) => {
            this.page = event.pageIndex + 1; // MatPaginator is 0-based, API is 1-based
            this.pageSize = event.pageSize;
            this.getStudentList();
        });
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
            row.name + 1
        }`;
    }

    // Search Filter

    classApplied = false;
    toggleClass() {
        this.classApplied = !this.classApplied;
    }

    copyToClipboard(input: HTMLInputElement) {
        input.select();
        document.execCommand('copy');
        this.snackBar.open('Link copied to clipboard!', 'Close', {
            duration: 2000,
            horizontalPosition: 'center',
            verticalPosition: 'top',
        });
    }

    applyFilter() {
        this.resetToFirstPage();
        this.getStudentList();
    }

    filterStatus(event: any) {
        this.selectedStatus = event.value ?? '';
        this.resetToFirstPage();
        this.getStudentList();
    }

    filterContactOwner(event: any) {
        this.selectedContactOwner = event.value ?? '';
        this.resetToFirstPage();
        this.getStudentList();
    }

    applyLocationFilter() {
        this.resetToFirstPage();
        this.getStudentList();
    }

    clearSearchLocation() {
        this.searchLocationField = '';
        this.resetToFirstPage();
        this.getStudentList();
    }

    filterInstituteType(event: any) {
        this.selectedInstituteType = event.value ?? '';
        this.resetToFirstPage();
        this.getStudentList();
    }

    filterCustomerType(event: any) {
        this.selectedCustomerType = event.value ?? '';
        this.resetToFirstPage();
        this.getStudentList();
    }

    filterState(event: any) {
        this.selectedState = event.value ?? '';
        this.selectedDistrict = '';
        this.updateDistrictOptions(this.selectedState);
        this.resetToFirstPage();
        this.getStudentList();
    }

    filterDistrict(event: any) {
        this.selectedDistrict = event.value ?? '';
        this.resetToFirstPage();
        this.getStudentList();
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

    filterDateRange() {
        this.resetToFirstPage();
        this.getStudentList();
    }

    clearFromDate() {
        this.fromDateFilter = null;
        this.resetToFirstPage();
        this.getStudentList();
    }

    clearToDate() {
        this.toDateFilter = null;
        this.resetToFirstPage();
        this.getStudentList();
    }

    clearAllFilters() {
        this.searchField = '';
        this.searchLocationField = '';
        this.selectedStatus = '';
        this.selectedContactOwner = '';
        this.selectedInstituteType = '';
        this.selectedCustomerType = '';
        this.selectedState = '';
        this.selectedDistrict = '';
        this.updateDistrictOptions('');
        this.fromDateFilter = null;
        this.toDateFilter = null;
        this.resetToFirstPage();
        this.getStudentList();
    }

    clearSearch() {
        this.searchField = ''; // Clear the input by setting the property to an empty string
        this.resetToFirstPage();
        this.getStudentList();
    }

    getSerialNumber(index: number): number {
        return (this.page - 1) * this.pageSize + index + 1;
    }

    private getStudentList(params?: any): void {
        console.log('********getting student*******');
        const requestParams = this.buildStudentParams(params);
        this.studentService.getStudent(this.page, requestParams).subscribe({
            next: (response) => {
                if (response && response.success) {
                    const students = response.data?.customer || [];
                    this.totalRecords = response.data?.total;

                    this.link = response?.data?.latestLink?.link || '';

                    this.ELEMENT_DATA = students.map((u: any) => {
                        const interestedVariants =
                            this.getInterestedVariants(u);
                        const ownerValue = Array.isArray(u?.contact_owner)
                            ? u.contact_owner.map(
                                  (owner: any) =>
                                      owner?.name ||
                                      owner?.user_name ||
                                      owner,
                              )
                            : u?.contact_owner?.name ||
                              u?.contact_owner?.user_name ||
                              u?.contact_owner ||
                              [];

                        const ownerDisplay = Array.isArray(ownerValue)
                            ? ownerValue.filter(Boolean).join(', ')
                            : ownerValue || 'N/A';

                        return {
                            id: u.id,
                            // studentID: u.unique_id || 'N/A',
                            name: u.firstName || 'N/A',
                            email: u.email || 'N/A',
                            location: u.user_location || 'N/A',
                            lead_source: u.lead_source || 'N/A',
                            phone: u.phone
                                ? u.code === 'OTHER'
                                    ? u.phone
                                    : `${u.code} ${u.phone}`
                                : '-',
                            courses: interestedVariants,
                            courses_display: interestedVariants,
                            contact_owner: ownerDisplay,
                            createdDate: this.getCreatedDate(u),
                            status: u.status,
                            action: '', // we will handle icons directly in template
                        };
                    });

                    console.log('this.ELEMENT_DATA', this.ELEMENT_DATA);

                    this.dataSource.data = this.ELEMENT_DATA;
                } else {
                    // this.toastr.error('Failed to load students', 'Error');
                    console.error(
                        'Failed to load students:',
                        response?.message
                    );
                }
            },
            error: (error) => {
                // this.toastr.error('Error loading students', 'Error');
                console.error('API error:', error);
            },
        });
    }

    private getInterestedVariants(student: any): string {
        const itemVariants = Array.isArray(student?.items)
            ? student.items
                  .map(
                      (item: any) =>
                          item?.service?.service_name || item?.service_name,
                  )
                  .filter(Boolean)
            : [];

        if (itemVariants.length) {
            return itemVariants.join(', ');
        }

        const courseVariants = Array.isArray(student?.courses)
            ? student.courses
                  .map((course: any) => course?.service_name || course)
                  .filter(Boolean)
            : student?.courses?.service_name || student?.courses
              ? [student?.courses?.service_name || student?.courses]
              : [];

        return courseVariants.length ? courseVariants.join(', ') : 'N/A';
    }

    private getCreatedDate(student: any): string {
        const createdDate = student?.created_date || student?.createdAt;

        return createdDate
            ? formatDate(createdDate, 'mediumDate', 'en-US')
            : 'N/A';
    }

    private buildStudentParams(baseParams?: HttpParams): HttpParams {
        let params = baseParams ?? new HttpParams();

        if (this.searchField?.trim()) {
            params = params.set('search', this.searchField.trim());
        }

        if (this.selectedStatus !== '') {
            params = params.set('status', this.selectedStatus);
        }

        if (this.selectedContactOwner !== '') {
            params = params.set('contact_owner', this.selectedContactOwner);
        }

        if (this.searchLocationField?.trim()) {
            params = params.set('search_location', this.searchLocationField.trim());
        }

        if (this.selectedInstituteType !== '') {
            params = params.set('institute_type', this.selectedInstituteType);
        }

        if (this.selectedCustomerType !== '') {
            params = params.set('customer_type', this.selectedCustomerType);
        }

        if (this.selectedState !== '') {
            params = params.set('state', this.selectedState);
        }

        if (this.selectedDistrict !== '') {
            params = params.set('district', this.selectedDistrict);
        }

        if (this.fromDateFilter) {
            params = params.set('from_date', this.formatDateParam(this.fromDateFilter));
        }

        if (this.toDateFilter) {
            params = params.set('to_date', this.formatDateParam(this.toDateFilter));
        }

        return params;
    }

    private formatDateParam(date: Date): string {
        return formatDate(date, 'yyyy-MM-dd', 'en-US');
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

    private loadCurrentUserType(): void {
        this.user_type = null;
        this.isAdmin = false;

        this.usersService.getProfile().subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.user_type = response.data?.user_type || null;
                    this.isAdmin = this.user_type === 'ADMIN';
                } else {
                    console.error('Failed to load profile:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }

    private resetToFirstPage(): void {
        this.page = 1;
        if (this.paginator) {
            this.paginator.firstPage();
        }
    }

    private updateDistrictOptions(state: string): void {
        const districts = INDIA_STATE_DISTRICT_MAP[state] || [];
        this.districtOptions = districts.map((district) => ({
            value: district,
            label: district,
        }));
        this.districtSearchTerm = '';
        this.filteredDistrictOptions = this.districtOptions;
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

    genarateLink() {
        this.studentService.generateLink().subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.link = response?.data?.link;

                    this.toastr.success(
                        response.message || 'Link Generated successfully',
                        'Success'
                    );
                } else {
                    this.toastr.error(
                        response?.message || 'Failed to Generate Link',
                        'Error'
                    );
                }
            },
            error: (error) => {
                console.error('Error Generate Link:', error);
                this.toastr.error(
                    error?.error?.message || 'Error Generate Link',
                    'Error'
                );
            },
        });
    }

      openConfirmDialog(id: any) {
        this.selectedId = id;
        this.dialogRef = this.dialog.open(this.confirmDialog);
    }

    deleteContact() {
        this.studentService.deleteContact(this.selectedId).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.selectedId = null;
                    this.dialogRef.close();
                    this.getStudentList();

                    if (this.dialogRef) {
                        this.dialogRef.close();
                    }
                    this.toastr.success(
                       response.message || 'Deleted successfully',
                        'Success'
                    );
                } else {
                    this.toastr.error(
                        response?.message || 'Failed to delete customer',
                        'Error'
                    );
                }
            },
            error: (error) => {
                console.error('Error Delete student:', error);
                this.toastr.error(
                    error?.error?.message || 'Error Delete student',
                    'Error'
                );
            },
        });
    }
}

export interface PeriodicElement {
    id: any;
    // studentID: string;
    name: any;
    email: string;
    location: string;
    phone: string;
    createdDate: any;
    courses: any;
    courses_display: string;
    contact_owner: any;
    lead_source: string;
    status: any;
    action: any;
}
