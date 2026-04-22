import { LeadStatus } from '../services/enums';

export const TITLE_OPTIONS = [
    { value: 'mr', label: 'Mr' },
    { value: 'mrs', label: 'Mrs' },
];

export const USER_LOCATION_OPTIONS = [
    { value: 'alappuzha', label: 'Alappuzha' },
    { value: 'ernakulam', label: 'Ernakulam' },
    { value: 'idukki', label: 'Idukki' },
    { value: 'kannur', label: 'Kannur' },
    { value: 'kasaragod', label: 'Kasaragod' },
    { value: 'kollam', label: 'Kollam' },
    { value: 'kottayam', label: 'Kottayam' },
    { value: 'kozhikode', label: 'Kozhikode' },
    { value: 'malappuram', label: 'Malappuram' },
    { value: 'palakkad', label: 'Palakkad' },
    { value: 'pathanamthitta', label: 'Pathanamthitta' },
    { value: 'thiruvananthapuram', label: 'Thiruvananthapuram' },
    { value: 'thrissur', label: 'Thrissur' },
    { value: 'wayanad', label: 'Wayanad' },
];

export const INSTITUTE_TYPE_OPTIONS = [
    { value: 'school', label: 'School' },
    { value: 'college', label: 'College' },
    { value: 'institute', label: 'Institute' },
    { value: 'madrasa', label: 'Madrasa' },
];

export const CUSTOMER_TYPE_OPTIONS = [
    { value: 'wholesale', label: 'Wholesale' },
    { value: 'retail', label: 'Retail' },
];

export const CUSTOMER_KIND_OPTIONS = [
    { value: 'individual', label: 'Individual' },
    { value: 'company', label: 'Company' },
];

export const ACTIVE_INACTIVE_OPTIONS = [
    { value: true, label: 'Active' },
    { value: false, label: 'Inactive' },
];

export const ACTIVE_INACTIVE_FILTER_OPTIONS = [
    { value: '', label: 'All' },
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
];

export const LEAD_STATUS_OPTIONS = [
    { value: LeadStatus.NEW, label: 'New' },
    { value: LeadStatus.WON, label: 'Won' },
    { value: LeadStatus.IN_PROGRESS, label: 'In Progress' },
    { value: LeadStatus.LOST, label: 'Lost' },
];

export const LEAD_STATUS_FILTER_OPTIONS = [
    { value: '', label: 'All' },
    ...LEAD_STATUS_OPTIONS,
];

export const TASK_PRIORITY_OPTIONS = [
    { value: 'None', label: 'None' },
    { value: 'Low', label: 'Low' },
    { value: 'Medium', label: 'Medium' },
    { value: 'High', label: 'High' },
];

export const TASK_STATUS_FILTER_OPTIONS = [
    { value: '', label: 'All' },
    { value: 'OPEN', label: 'OPEN' },
    { value: 'ONGOING', label: 'ONGOING' },
    { value: 'COMPLETED', label: 'COMPLETED' },
    { value: 'OTHER', label: 'OTHER' },
];

export const TASK_PRIORITY_FILTER_OPTIONS = [
    { value: '', label: 'All' },
    ...TASK_PRIORITY_OPTIONS,
];

export const TASK_COMMUNICATION_TYPE_OPTIONS = [
    { value: 'call', label: 'Call' },
    { value: 'whatsapp', label: 'WhatsApp' },
    { value: 'email', label: 'Email' },
    { value: 'sms', label: 'SMS' },
    { value: 'meeting', label: 'Meeting' },
];

export const TASK_CALL_STATUS_OPTIONS = [
    { value: 'connected', label: 'Connected' },
    { value: 'not_reachable', label: 'Not Reachable' },
    { value: 'no_answer', label: 'No Answer' },
    { value: 'busy', label: 'Busy' },
];

export const TASK_CUSTOMER_RESPONSE_OPTIONS = [
    { value: 'positive', label: '+ve' },
    { value: 'neutral', label: 'Neutral' },
    { value: 'negative', label: '-ve' },
];

export const TASK_INTEREST_LEVEL_OPTIONS = [
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' },
];

export const PRODUCT_OPTIONS = [
    { value: 'INTERACTIVE_PANEL', label: 'Interactive panel' },
    { value: 'SIGNAGE_BOARD', label: 'Signage board' },
];
