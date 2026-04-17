import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root',
})
export class InvoiceService {
    private apiUrl = environment.apiBaseUrl;

    constructor(private http: HttpClient) {}

    createInvoice(payload: any): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/admin/invoice/create`, payload);
    }

    updateInvoice(payload: any, invoiceId: any): Observable<any> {
        return this.http.patch<any>(
            `${this.apiUrl}/admin/invoice/update/${invoiceId}`,
            payload,
        );
    }

    getInvoiceList(page: number, params?: HttpParams): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/admin/invoice/list/${page}`, {
            params,
        });
    }

    buildListParams(filters: Record<string, any>): HttpParams {
        let params = new HttpParams();

        Object.entries(filters).forEach(([key, value]) => {
            if (value !== null && value !== undefined && value !== '') {
                params = params.set(key, value);
            }
        });

        return params;
    }
}
