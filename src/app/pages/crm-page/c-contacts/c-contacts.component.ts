import { formatDate, NgClass, NgFor, NgIf } from '@angular/common';
import { Component, TemplateRef, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { SelectionModel } from '@angular/cdk/collections';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import { ContactService } from '../../../services/contact.service';
import { ToastrService } from 'ngx-toastr';
import { HttpParams } from '@angular/common/http';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatIcon } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { UsersService } from '../../../services/users.service';
import { CourseService } from '../../../services/course.service';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import {
    ACTIVE_INACTIVE_FILTER_OPTIONS,
    ACTIVE_INACTIVE_OPTIONS,
    INDIA_STATE_DISTRICT_MAP,
    INDIA_STATE_OPTIONS,
    INSTITUTE_TYPE_OPTIONS,
} from '../../../shared/crm-field-options';

@Component({
    selector: 'app-c-contacts',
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
        MatSelectModule,

        MatDatepickerModule,
        MatNativeDateModule,
        MatInputModule,
        MatSelectModule,

        MatCardModule,
        MatMenuModule,
        MatButtonModule,
        MatTableModule,
        MatPaginatorModule,
        NgIf,
        MatTooltipModule,
        MatProgressBarModule,
        MatIcon,
        FormsModule, // ✅ needed for [(ngModel)]
        MatDialogModule,
        NgFor,
        NgClass,
    ],
    templateUrl: './c-contacts.component.html',
    styleUrl: './c-contacts.component.scss',
})
export class CContactsComponent {
    ELEMENT_DATA: PeriodicElement[] = [];
    readonly statusOptions = ACTIVE_INACTIVE_FILTER_OPTIONS;
    private readonly statusLabelMap = new Map(
        ACTIVE_INACTIVE_OPTIONS.map((option) => [option.value, option.label]),
    );
    readonly instituteTypeOptions = INSTITUTE_TYPE_OPTIONS;
    readonly stateOptions = INDIA_STATE_OPTIONS;
    filteredStateOptions = INDIA_STATE_OPTIONS;
    districtOptions: { value: string; label: string }[] = [];
    filteredDistrictOptions: { value: string; label: string }[] = [];

    page: number = 1;
    pageSize: number = 20;
    totalRecords: number = 0;
    contacts: any;
    searchField: string = ''; // Initialize the property
    searchLocationField: string = '';
    selectedStatus: string = '';
    selectedContactOwner: string = '';
    selectedInstituteType: string = '';
    selectedState: string = '';
    selectedDistrict: string = '';
    stateSearchTerm = '';
    districtSearchTerm = '';
    searchFieldUser: string = '';
    users: any;
    user_type: any;
    searchFieldCourse: string = '';
    courses: any;
    fromDateFilter: Date | null = null;
    toDateFilter: Date | null = null;
    selectedAssignUsers: any[] = [];
    isAssignSubmitting = false;

    displayedColumns: string[] = [
        'select',
        // 'contactID',
        'sr',
        'name',
                'owner',

        'email',
        'phone',
        'location',
        'created_date',
        'status',
        'lead_source',
        'action',
    ];

    dataSource = new MatTableDataSource<PeriodicElement>(this.ELEMENT_DATA);
    selection = new SelectionModel<PeriodicElement>(true, []);

    @ViewChild(MatPaginator) paginator!: MatPaginator;

    @ViewChild('confirmDialog') confirmDialog!: TemplateRef<any>;
    @ViewChild('assignDialog') assignDialog!: TemplateRef<any>;
    dialogRef!: MatDialogRef<any>;
    assignDialogRef!: MatDialogRef<any>;
    selectedId: any;

    constructor(
        public themeService: CustomizerSettingsService,
        private contactService: ContactService,
        private toastr: ToastrService,
        private usersService: UsersService,
        private courseService: CourseService,
        private dialog: MatDialog
    ) {}

    ngOnInit(): void {
        this.user_type =
            typeof localStorage !== 'undefined'
                ? localStorage.getItem('user_type')
                : null;
        this.getContactList();
        this.getUserList();
        this.getCourseList();
    }

    ngAfterViewInit() {
        // listen to paginator changes
        console.log('**********page changed**********');
        this.paginator.page.subscribe((event) => {
            this.page = event.pageIndex + 1; // MatPaginator is 0-based, API is 1-based
            this.pageSize = event.pageSize;
            this.getContactList();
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
    filterUser(event: any) {
        this.selectedContactOwner = event.value ?? '';
        this.resetToFirstPage();
        this.getContactList();
    }
    clearSearchUser() {
        this.searchFieldUser = ''; // Clear the input by setting the property to an empty string
        this.getUserList();
    }
    searchUser() {
        console.log('user search keyword', this.searchFieldUser);
        this.getUserList(this.searchFieldUser);
    }
    filterCreatedDate(event: any) {
        // this.createdDateFilter = event.value;
        this.applyAllFilters();
    }

    filterDueDate(event: any) {
        // this.dueDateFilter = event.value;
        this.applyAllFilters();
    }

    filterPriority(event: any) {
        // this.priorityFilter = event.value;
        this.applyAllFilters();
    }

    applyAllFilters() {
        this.dataSource.filter = '' + Math.random(); // Trigger table refresh
    }

    filterStatus(event: any) {
        this.selectedStatus = event.value ?? '';
        this.resetToFirstPage();
        this.getContactList();
    }

    applyLocationFilter() {
        this.resetToFirstPage();
        this.getContactList();
    }

    clearSearchLocation() {
        this.searchLocationField = '';
        this.resetToFirstPage();
        this.getContactList();
    }

    filterInstituteType(event: any) {
        this.selectedInstituteType = event.value ?? '';
        this.resetToFirstPage();
        this.getContactList();
    }

    filterState(event: any) {
        this.selectedState = event.value ?? '';
        this.selectedDistrict = '';
        this.updateDistrictOptions(this.selectedState);
        this.resetToFirstPage();
        this.getContactList();
    }

    filterDistrict(event: any) {
        this.selectedDistrict = event.value ?? '';
        this.resetToFirstPage();
        this.getContactList();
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
        this.getContactList();
    }

    clearFromDate() {
        this.fromDateFilter = null;
        this.resetToFirstPage();
        this.getContactList();
    }

    clearToDate() {
        this.toDateFilter = null;
        this.resetToFirstPage();
        this.getContactList();
    }

    clearAllFilters() {
        this.searchField = '';
        this.searchLocationField = '';
        this.selectedStatus = '';
        this.selectedContactOwner = '';
        this.selectedInstituteType = '';
        this.selectedState = '';
        this.selectedDistrict = '';
        this.updateDistrictOptions('');
        this.fromDateFilter = null;
        this.toDateFilter = null;
        this.resetToFirstPage();
        this.getContactList();
    }

    filterCourse(event: any) {
        console.log('***event***', event.value);

        let params = new HttpParams();

        params = params.set('schoolId', event.value);
        this.getCourseList(params);
    }
    searchCourse() {
        console.log('course search keyword', this.searchFieldCourse);
        this.getCourseList(this.searchFieldCourse);
    }
    clearSearchCourse() {
        this.searchFieldCourse = ''; // Clear the input by setting the property to an empty string
        this.getCourseList();
    }

    private getCourseList(search?: any): void {
        let params = new HttpParams().set('status', true);

        if (search) {
            params = params.set('search', search);
        }

        this.courseService.getCourse(this.page, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.courses = response.data?.services || [];
                } else {
                    // this.toastr.error('Failed to load users', 'Failed');
                    console.error('Failed to load courses:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }

    resetFilters() {
        // this.createdDateFilter = null;
        // this.dueDateFilter = null;
        // this.priorityFilter = '';
        // this.statusFilter = '';
        this.applyAllFilters();
    }

    // applyFilter(event: Event) {
    //     const filterValue = (event.target as HTMLInputElement).value;
    //     console.log('filterValue => ???? ',filterValue.trim().toLowerCase())
    //     this.dataSource.filter = filterValue.trim().toLowerCase();
    // }

    /** The label for the checkbox on the passed row */
    checkboxLabel(row?: PeriodicElement): string {
        if (!row) {
            return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
        }
        return `${this.selection.isSelected(row) ? 'deselect' : 'select'} row ${
            row.name
        }`;
    }

    applyFilter() {
        this.resetToFirstPage();
        this.getContactList();
    }

    clearSearch() {
        this.searchField = ''; // Clear the input by setting the property to an empty string
        this.resetToFirstPage();
        this.getContactList();
    }

    getSerialNumber(index: number): number {
        return (this.page - 1) * this.pageSize + index + 1;
    }
    private getUserList(search?: any): void {
        let params = new HttpParams();

        if (search) {
            params = params.set('search', search);
        }

        this.usersService.getActiveUsers(this.page, params).subscribe({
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

    private getContactList(params?: any): void {
        const requestParams = this.buildContactParams(params);
        this.contactService.getContact(this.page, requestParams).subscribe({
            next: (response) => {
                if (response && response.success) {
                    const contacts = response.data?.contacts || [];
                    this.totalRecords = response.data?.total || contacts.length;

                    this.ELEMENT_DATA = contacts.map((u: any) => {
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
                        contactID: u.school || 'N/A',
                        owner: ownerDisplay,

                        name: u.contact_name || 'N/A',
                        email: u.email || 'N/A',
                        location: u.user_location || 'N/A',
                        lead_source: u.lead_source || 'N/A',
                        lead_status: u.lead_status || 'OTHER',
                        created_date: this.formatDisplayDate(
                            u.created_date || u.createdAt
                        ),
                        phone: u.phone
                            ? u.code === 'OTHER'
                                ? u.phone
                                : `${u.code} ${u.phone}`
                            : '-',

                        status: this.normalizeContactStatus(u.status),
                        action: '', // we will handle icons directly in template
                        };
                    });

                    this.dataSource.data = this.ELEMENT_DATA;
                    this.selection.clear();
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

    private buildContactParams(baseParams?: HttpParams): HttpParams {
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

    private formatDisplayDate(dateValue: string | Date | null | undefined): string {
        if (!dateValue) {
            return 'N/A';
        }

        try {
            return formatDate(dateValue, 'dd MMM yyyy', 'en-US');
        } catch {
            return String(dateValue);
        }
    }

    getStatusLabel(status: any): string {
        const normalizedStatus = this.normalizeContactStatus(status);

        if (!normalizedStatus) {
            return 'N/A';
        }

        return (
            this.statusLabelMap.get(normalizedStatus) ||
            normalizedStatus.replace(/_/g, ' ')
        );
    }

    getContactStatusClass(status: any): string {
        switch (this.normalizeContactStatus(status)) {
            case 'NEW':
                return 'new';
            case 'DETAILS_SHARED':
                return 'won';
            case 'NOT_REACHABLE':
                return 'on-hold';
            case 'NOT_INTERESTED':
                return 'lost';
            case 'NOT_ENQUIRED':
                return 'other';
            case 'INACTIVE':
                return 'deactive';
            default:
                return 'active';
        }
    }

    isInactiveStatus(status: any): boolean {
        return this.normalizeContactStatus(status) === 'INACTIVE';
    }

    private normalizeContactStatus(status: any): string {
        if (typeof status === 'string') {
            const normalized = status.trim();

            if (!normalized) {
                return '';
            }

            if (normalized.toLowerCase() === 'true') {
                return 'ACTIVE';
            }

            if (normalized.toLowerCase() === 'false') {
                return 'INACTIVE';
            }

            return normalized.toUpperCase();
        }

        return status ? 'ACTIVE' : 'INACTIVE';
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


    openConfirmDialog(id: any) {
        this.selectedId = id;
        this.dialogRef = this.dialog.open(this.confirmDialog);
    }

    openAssignDialog() {
        if (!this.selection.hasValue()) {
            return;
        }

        this.selectedAssignUsers = [];
        this.assignDialogRef = this.dialog.open(this.assignDialog, {
            width: '420px',
        });
    }

    submitAssignTo() {
        if (!this.selection.hasValue() || !this.selectedAssignUsers.length) {
            this.toastr.error('Please select at least one user', 'Error');
            return;
        }

        this.isAssignSubmitting = true;
        const payload = {
            contact_ids: this.selection.selected.map((contact) =>
                String(contact.id)
            ),
            contact_owner: this.selectedAssignUsers.map((userId) =>
                String(userId)
            ),
        };

        this.contactService.updateContactOwner(payload).subscribe({
            next: (response) => {
                this.isAssignSubmitting = false;

                if (response && response.success) {
                    this.assignDialogRef.close();
                    this.selectedAssignUsers = [];
                    this.selection.clear();
                    this.getContactList();
                    this.toastr.success(
                        response.message || 'Contacts assigned successfully',
                        'Success'
                    );
                } else {
                    this.toastr.error(
                        response?.message || 'Failed to assign contacts',
                        'Error'
                    );
                }
            },
            error: (error) => {
                this.isAssignSubmitting = false;
                console.error('Error assigning contacts:', error);
                this.toastr.error(
                    error?.error?.message || 'Error assigning contacts',
                    'Error'
                );
            },
        });
    }

    deleteContact() {
        this.contactService.deleteContact(this.selectedId).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.selectedId = null;
                    this.dialogRef.close();
                    this.getContactList();

                    if (this.dialogRef) {
                        this.dialogRef.close();
                    }
                    this.toastr.success(
                       response.message || 'Deleted successfully',
                        'Success'
                    );
                } else {
                    this.toastr.error(
                        response?.message || 'Failed to delete contact',
                        'Error'
                    );
                }
            },
            error: (error) => {
                console.error('Error Delete contact:', error);
                this.toastr.error(
                    error?.error?.message || 'Error Delete contact',
                    'Error'
                );
            },
        });
    }
}

export interface PeriodicElement {
    id: any;
    contactID: string;
    name: any;
    email: string;
    location: string;

    phone: string;
    owner: any;
    created_date: string;
    lead_source: string;
    status: any;
    lead_status: any;
    action: any;
}
