import { NgFor, NgIf } from '@angular/common';
import { Component, TemplateRef, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { SelectionModel } from '@angular/cdk/collections';
import { FormsModule } from '@angular/forms';
import { HttpParams } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import { StudentService } from '../../../services/student.services';
import { UsersService } from '../../../services/users.service';
import {
    CUSTOMER_TYPE_OPTIONS,
    INDIA_STATE_DISTRICT_MAP,
    INDIA_STATE_OPTIONS,
    INSTITUTE_TYPE_OPTIONS,
    LEAD_STATUS_FILTER_OPTIONS,
} from '../../../shared/crm-field-options';

@Component({
    selector: 'app-c-customers',
    imports: [
        MatCardModule,
        MatMenuModule,
        MatButtonModule,
        RouterLink,
        MatTableModule,
        MatPaginatorModule,
        NgIf,
        NgFor,
        MatCheckboxModule,
        MatTooltipModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatSelectModule,
        FormsModule,
    ],
    templateUrl: './c-customers.component.html',
    styleUrl: './c-customers.component.scss',
})
export class CCustomersComponent {
    ELEMENT_DATA: PeriodicElement[] = [];
    readonly statusOptions = LEAD_STATUS_FILTER_OPTIONS;
    readonly instituteTypeOptions = INSTITUTE_TYPE_OPTIONS;
    readonly customerTypeOptions = [{ value: '', label: 'All' }, ...CUSTOMER_TYPE_OPTIONS];
    readonly stateOptions = INDIA_STATE_OPTIONS;
    filteredStateOptions = INDIA_STATE_OPTIONS;
    districtOptions: { value: string; label: string }[] = [];
    filteredDistrictOptions: { value: string; label: string }[] = [];

    page: number = 1;
    pageSize: number = 20;
    totalRecords: number = 0;
    searchField: string = '';
    searchLocationField: string = '';
    selectedStatus: string = '';
    selectedContactOwner: string = '';
    selectedInstituteType: string = '';
    selectedCustomerType: string = '';
    selectedState: string = '';
    selectedDistrict: string = '';
    stateSearchTerm = '';
    districtSearchTerm = '';
    users: any;
    user_type: any;

    displayedColumns: string[] = [
        'sr',
        'customer',
        'email',
        'phone',
        'courses',
        'contact_owner',
        'status',
        'action',
    ];
    dataSource = new MatTableDataSource<PeriodicElement>(this.ELEMENT_DATA);
    selection = new SelectionModel<PeriodicElement>(true, []);

    @ViewChild(MatPaginator) paginator!: MatPaginator;
    @ViewChild('confirmDialog') confirmDialog!: TemplateRef<any>;
    dialogRef!: MatDialogRef<any>;
    selectedId: any;

    constructor(
        public themeService: CustomizerSettingsService,
        private studentService: StudentService,
        private usersService: UsersService,
        private toastr: ToastrService,
        private dialog: MatDialog
    ) {}

    ngOnInit(): void {
        this.user_type =
            typeof localStorage !== 'undefined'
                ? localStorage.getItem('user_type')
                : null;
        this.getCustomerList();
        this.getUserList();
    }

    ngAfterViewInit() {
        this.paginator.page.subscribe((event) => {
            this.page = event.pageIndex + 1;
            this.pageSize = event.pageSize;
            this.getCustomerList();
        });
    }

    isAllSelected() {
        const numSelected = this.selection.selected.length;
        const numRows = this.dataSource.data.length;
        return numSelected === numRows;
    }

    toggleAllRows() {
        if (this.isAllSelected()) {
            this.selection.clear();
            return;
        }
        this.selection.select(...this.dataSource.data);
    }

    checkboxLabel(row?: PeriodicElement): string {
        if (!row) {
            return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
        }
        return `${this.selection.isSelected(row) ? 'deselect' : 'select'} row ${
            row.customer + 1
        }`;
    }

    applyFilter() {
        this.resetToFirstPage();
        this.getCustomerList();
    }

    clearSearch() {
        this.searchField = '';
        this.resetToFirstPage();
        this.getCustomerList();
    }

    filterStatus(event: any) {
        this.selectedStatus = event.value ?? '';
        this.resetToFirstPage();
        this.getCustomerList();
    }

    filterContactOwner(event: any) {
        this.selectedContactOwner = event.value ?? '';
        this.resetToFirstPage();
        this.getCustomerList();
    }

    applyLocationFilter() {
        this.resetToFirstPage();
        this.getCustomerList();
    }

    clearSearchLocation() {
        this.searchLocationField = '';
        this.resetToFirstPage();
        this.getCustomerList();
    }

    filterInstituteType(event: any) {
        this.selectedInstituteType = event.value ?? '';
        this.resetToFirstPage();
        this.getCustomerList();
    }

    filterCustomerType(event: any) {
        this.selectedCustomerType = event.value ?? '';
        this.resetToFirstPage();
        this.getCustomerList();
    }

    filterState(event: any) {
        this.selectedState = event.value ?? '';
        this.selectedDistrict = '';
        this.updateDistrictOptions(this.selectedState);
        this.resetToFirstPage();
        this.getCustomerList();
    }

    filterDistrict(event: any) {
        this.selectedDistrict = event.value ?? '';
        this.resetToFirstPage();
        this.getCustomerList();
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

    getSerialNumber(index: number): number {
        return (this.page - 1) * this.pageSize + index + 1;
    }

    openConfirmDialog(id: any) {
        this.selectedId = id;
        this.dialogRef = this.dialog.open(this.confirmDialog);
    }

    deleteCustomer() {
        this.studentService.deleteContact(this.selectedId).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.selectedId = null;
                    this.dialogRef.close();
                    this.getCustomerList();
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
                console.error('Error Delete customer:', error);
                this.toastr.error(
                    error?.error?.message || 'Error Delete customer',
                    'Error'
                );
            },
        });
    }

    private getCustomerList(): void {
        const requestParams = this.buildCustomerParams();
        this.studentService.getStudent(this.page, requestParams).subscribe({
            next: (response) => {
                if (response && response.success) {
                    const customers = response.data?.customer || [];
                    this.totalRecords = response.data?.total || customers.length;

                    this.ELEMENT_DATA = customers.map((u: any) => {
                        const coursesValue = Array.isArray(u?.courses)
                            ? u.courses.map((c: any) => c?.service_name || c)
                            : u?.courses?.service_name || u?.courses || '';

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

                        return {
                            id: u.id,
                            customer: u.firstName || u.customer_name || 'N/A',
                            email: u.email || 'N/A',
                            phone: u.phone
                                ? u.code === 'OTHER'
                                    ? u.phone
                                    : `${u.code} ${u.phone}`
                                : '-',
                            courses_display: Array.isArray(coursesValue)
                                ? coursesValue.filter(Boolean).join(', ')
                                : coursesValue || 'N/A',
                            contact_owner: Array.isArray(ownerValue)
                                ? ownerValue.filter(Boolean).join(', ')
                                : ownerValue || 'N/A',
                            status: u.status,
                            action: '',
                        };
                    });

                    this.dataSource.data = this.ELEMENT_DATA;
                } else {
                    console.error('Failed to load customers:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }

    private buildCustomerParams(): HttpParams {
        let params = new HttpParams();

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

        return params;
    }

    private getUserList(): void {
        this.usersService.getUsers(this.page).subscribe({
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
}

export interface PeriodicElement {
    id: any;
    customer: any;
    email: string;
    phone: string;
    courses_display: string;
    contact_owner: any;
    status: any;
    action: any;
}
