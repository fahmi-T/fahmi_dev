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

export const INDIA_STATE_DISTRICT_MAP: Record<string, string[]> = {
    'Andhra Pradesh': [
        'Anantapur', 'Chittoor', 'East Godavari', 'Guntur', 'Kadapa',
        'Krishna', 'Kurnool', 'Nellore', 'Prakasam', 'Srikakulam',
        'Visakhapatnam', 'Vizianagaram', 'West Godavari',
    ],
    'Arunachal Pradesh': [
        'Tawang', 'West Kameng', 'East Kameng', 'Papum Pare', 'Kurung Kumey',
        'Kra Daadi', 'Lower Subansiri', 'Upper Subansiri', 'West Siang',
        'East Siang', 'Siang', 'Lower Siang', 'Upper Siang', 'Lower Dibang Valley',
        'Dibang Valley', 'Anjaw', 'Lohit', 'Namsai', 'Changlang', 'Tirap',
        'Longding',
    ],
    'Assam': [
        'Baksa', 'Barpeta', 'Biswanath', 'Bongaigaon', 'Cachar', 'Charaideo',
        'Chirang', 'Darrang', 'Dhemaji', 'Dhubri', 'Dibrugarh', 'Dima Hasao',
        'Goalpara', 'Golaghat', 'Hailakandi', 'Hojai', 'Jorhat', 'Kamrup',
        'Kamrup Metropolitan', 'Karbi Anglong', 'Karimganj', 'Kokrajhar',
        'Lakhimpur', 'Majuli', 'Morigaon', 'Nagaon', 'Nalbari', 'Sivasagar',
        'Sonitpur', 'South Salmara-Mankachar', 'Tinsukia', 'Udalguri', 'West Karbi Anglong',
    ],
    'Bihar': [
        'Araria', 'Arwal', 'Aurangabad', 'Banka', 'Begusarai', 'Bhagalpur',
        'Bhojpur', 'Buxar', 'Darbhanga', 'East Champaran', 'Gaya', 'Gopalganj',
        'Jamui', 'Jehanabad', 'Kaimur', 'Katihar', 'Khagaria', 'Kishanganj',
        'Lakhisarai', 'Madhepura', 'Madhubani', 'Munger', 'Muzaffarpur',
        'Nalanda', 'Nawada', 'Patna', 'Purnia', 'Rohtas', 'Saharsa',
        'Samastipur', 'Saran', 'Sheikhpura', 'Sheohar', 'Sitamarhi',
        'Siwan', 'Supaul', 'Vaishali', 'West Champaran',
    ],
    'Chhattisgarh': [
        'Balod', 'Baloda Bazar', 'Balrampur', 'Bastar', 'Bemetara', 'Bijapur',
        'Bilaspur', 'Dantewada', 'Dhamtari', 'Durg', 'Gariaband', 'Janjgir-Champa',
        'Jashpur', 'Kabirdham', 'Kanker', 'Kondagaon', 'Korba', 'Koriya',
        'Mahasamund', 'Mungeli', 'Narayanpur', 'Raigarh', 'Raipur', 'Rajnandgaon',
        'Sukma', 'Surajpur', 'Surguja',
    ],
    'Goa': ['North Goa', 'South Goa'],
    'Gujarat': [
        'Ahmedabad', 'Amreli', 'Anand', 'Aravalli', 'Banaskantha', 'Bharuch',
        'Bhavnagar', 'Botad', 'Chhota Udaipur', 'Dahod', 'Dang', 'Devbhoomi Dwarka',
        'Gandhinagar', 'Gir Somnath', 'Jamnagar', 'Junagadh', 'Kheda', 'Kutch',
        'Mahisagar', 'Mehsana', 'Morbi', 'Narmada', 'Navsari', 'Panchmahal',
        'Patan', 'Porbandar', 'Rajkot', 'Sabarkantha', 'Surat', 'Surendranagar',
        'Tapi', 'Vadodara', 'Valsad',
    ],
    'Haryana': [
        'Ambala', 'Bhiwani', 'Charkhi Dadri', 'Faridabad', 'Fatehabad', 'Gurugram',
        'Hisar', 'Jhajjar', 'Jind', 'Kaithal', 'Karnal', 'Kurukshetra',
        'Mahendragarh', 'Nuh', 'Palwal', 'Panchkula', 'Panipat', 'Rewari',
        'Rohtak', 'Sirsa', 'Sonipat', 'Yamunanagar',
    ],
    'Himachal Pradesh': [
        'Bilaspur', 'Chamba', 'Hamirpur', 'Kangra', 'Kinnaur', 'Kullu',
        'Lahaul and Spiti', 'Mandi', 'Shimla', 'Sirmaur', 'Solan', 'Una',
    ],
    'Jammu and Kashmir': [
        'Anantnag', 'Bandipora', 'Baramulla', 'Budgam', 'Doda', 'Ganderbal',
        'Jammu', 'Kathua', 'Kishtwar', 'Kulgam', 'Kupwara', 'Poonch',
        'Pulwama', 'Rajouri', 'Ramban', 'Reasi', 'Samba', 'Shopian', 'Srinagar', 'Udhampur',
    ],
    'Jharkhand': [
        'Bokaro', 'Chatra', 'Deoghar', 'Dhanbad', 'Dumka', 'East Singhbhum',
        'Garhwa', 'Giridih', 'Godda', 'Gumla', 'Hazaribagh', 'Jamtara',
        'Khunti', 'Koderma', 'Latehar', 'Lohardaga', 'Pakur', 'Palamu',
        'Ramgarh', 'Ranchi', 'Sahibganj', 'Seraikela Kharsawan', 'Simdega', 'West Singhbhum',
    ],
    'Karnataka': [
        'Bagalkot', 'Ballari', 'Belagavi', 'Bengaluru Rural', 'Bengaluru Urban',
        'Bidar', 'Chamarajanagar', 'Chikballapur', 'Chikkamagaluru', 'Chitradurga',
        'Dakshina Kannada', 'Davanagere', 'Dharwad', 'Gadag', 'Hassan', 'Haveri',
        'Kalaburagi', 'Kodagu', 'Kolar', 'Koppal', 'Mandya', 'Mysuru', 'Raichur',
        'Ramanagara', 'Shivamogga', 'Tumakuru', 'Udupi', 'Uttara Kannada',
        'Vijayapura', 'Yadgir',
    ],
    'Kerala': [
        'Alappuzha', 'Ernakulam', 'Idukki', 'Kannur', 'Kasaragod', 'Kollam',
        'Kottayam', 'Kozhikode', 'Malappuram', 'Palakkad', 'Pathanamthitta',
        'Thiruvananthapuram', 'Thrissur', 'Wayanad',
    ],
    'Madhya Pradesh': [
        'Agar Malwa', 'Alirajpur', 'Anuppur', 'Ashoknagar', 'Balaghat', 'Barwani',
        'Betul', 'Bhind', 'Bhopal', 'Burhanpur', 'Chhatarpur', 'Chhindwara',
        'Damoh', 'Datia', 'Dewas', 'Dhar', 'Dindori', 'Guna', 'Gwalior',
        'Harda', 'Hoshangabad', 'Indore', 'Jabalpur', 'Jhabua', 'Katni',
        'Khandwa', 'Khargone', 'Mandla', 'Mandsaur', 'Morena', 'Narsinghpur',
        'Neemuch', 'Panna', 'Raisen', 'Rajgarh', 'Ratlam', 'Rewa', 'Sagar',
        'Satna', 'Sehore', 'Seoni', 'Shahdol', 'Shajapur', 'Sheopur', 'Shivpuri',
        'Sidhi', 'Singrauli', 'Tikamgarh', 'Ujjain', 'Umaria', 'Vidisha',
    ],
    'Maharashtra': [
        'Ahmednagar', 'Akola', 'Amravati', 'Aurangabad', 'Beed', 'Bhandara',
        'Buldhana', 'Chandrapur', 'Dhule', 'Gadchiroli', 'Gondia', 'Hingoli',
        'Jalgaon', 'Jalna', 'Kolhapur', 'Latur', 'Mumbai City', 'Mumbai Suburban',
        'Nagpur', 'Nanded', 'Nandurbar', 'Nashik', 'Osmanabad', 'Palghar',
        'Parbhani', 'Pune', 'Raigad', 'Ratnagiri', 'Sangli', 'Satara', 'Sindhudurg',
        'Solapur', 'Thane', 'Wardha', 'Washim', 'Yavatmal',
    ],
    'Manipur': [
        'Bishnupur', 'Chandel', 'Churachandpur', 'Imphal East', 'Imphal West',
        'Jiribam', 'Kakching', 'Kamjong', 'Kangpokpi', 'Noney', 'Pherzawl',
        'Senapati', 'Tamenglong', 'Tengnoupal', 'Thoubal', 'Ukhrul',
    ],
    'Meghalaya': [
        'East Garo Hills', 'East Jaintia Hills', 'East Khasi Hills',
        'North Garo Hills', 'Ri Bhoi', 'South Garo Hills', 'South West Garo Hills',
        'South West Khasi Hills', 'West Garo Hills', 'West Jaintia Hills', 'West Khasi Hills',
    ],
    'Mizoram': [
        'Aizawl', 'Champhai', 'Kolasib', 'Lawngtlai', 'Lunglei',
        'Mamit', 'Saiha', 'Serchhip',
    ],
    'Nagaland': [
        'Dimapur', 'Kiphire', 'Kohima', 'Longleng', 'Mokokchung', 'Mon',
        'Peren', 'Phek', 'Tuensang', 'Wokha', 'Zunheboto',
    ],
    'Odisha': [
        'Angul', 'Balangir', 'Balasore', 'Bargarh', 'Bhadrak', 'Boudh',
        'Cuttack', 'Deogarh', 'Dhenkanal', 'Gajapati', 'Ganjam', 'Jagatsinghpur',
        'Jajpur', 'Jharsuguda', 'Kalahandi', 'Kandhamal', 'Kendrapara', 'Kendujhar',
        'Khordha', 'Koraput', 'Malkangiri', 'Mayurbhanj', 'Nabarangpur', 'Nayagarh',
        'Nuapada', 'Puri', 'Rayagada', 'Sambalpur', 'Subarnapur', 'Sundargarh',
    ],
    'Punjab': [
        'Amritsar', 'Barnala', 'Bathinda', 'Faridkot', 'Fatehgarh Sahib',
        'Fazilka', 'Ferozepur', 'Gurdaspur', 'Hoshiarpur', 'Jalandhar',
        'Kapurthala', 'Ludhiana', 'Mansa', 'Moga', 'Mohali', 'Muktsar',
        'Pathankot', 'Patiala', 'Rupnagar', 'Sangrur', 'Shaheed Bhagat Singh Nagar', 'Tarn Taran',
    ],
    'Rajasthan': [
        'Ajmer', 'Alwar', 'Banswara', 'Baran', 'Barmer', 'Bharatpur', 'Bhilwara',
        'Bikaner', 'Bundi', 'Chittorgarh', 'Churu', 'Dausa', 'Dholpur',
        'Dungarpur', 'Hanumangarh', 'Jaipur', 'Jaisalmer', 'Jalore', 'Jhalawar',
        'Jhunjhunu', 'Jodhpur', 'Karauli', 'Kota', 'Nagaur', 'Pali', 'Pratapgarh',
        'Rajsamand', 'Sawai Madhopur', 'Sikar', 'Sirohi', 'Sri Ganganagar',
        'Tonk', 'Udaipur',
    ],
    'Sikkim': ['East Sikkim', 'North Sikkim', 'South Sikkim', 'West Sikkim'],
    'Tamil Nadu': [
        'Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore', 'Dharmapuri',
        'Dindigul', 'Erode', 'Kallakurichi', 'Kanchipuram', 'Kanyakumari',
        'Karur', 'Krishnagiri', 'Madurai', 'Mayiladuthurai', 'Nagapattinam',
        'Namakkal', 'Nilgiris', 'Perambalur', 'Pudukkottai', 'Ramanathapuram',
        'Ranipet', 'Salem', 'Sivaganga', 'Tenkasi', 'Thanjavur', 'Theni',
        'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli', 'Tirupathur', 'Tiruppur',
        'Tiruvallur', 'Tiruvannamalai', 'Tiruvarur', 'Vellore', 'Viluppuram', 'Virudhunagar',
    ],
    'Telangana': [
        'Adilabad', 'Bhadradri Kothagudem', 'Hyderabad', 'Jagtial', 'Jangaon',
        'Jayashankar Bhupalpally', 'Jogulamba Gadwal', 'Kamareddy', 'Karimnagar',
        'Khammam', 'Komaram Bheem', 'Mahabubabad', 'Mahabubnagar', 'Mancherial',
        'Medak', 'Medchal-Malkajgiri', 'Nagarkurnool', 'Nalgonda', 'Narayanpet',
        'Nirmal', 'Nizamabad', 'Peddapalli', 'Rajanna Sircilla', 'Ranga Reddy',
        'Sangareddy', 'Siddipet', 'Suryapet', 'Vikarabad', 'Wanaparthy',
        'Warangal Rural', 'Warangal Urban', 'Yadadri Bhuvanagiri',
    ],
    'Tripura': [
        'Dhalai', 'Gomati', 'Khowai', 'North Tripura', 'Sepahijala',
        'South Tripura', 'Unakoti', 'West Tripura',
    ],
    'Uttar Pradesh': [
        'Agra', 'Aligarh', 'Ambedkar Nagar', 'Amethi', 'Amroha', 'Auraiya',
        'Ayodhya', 'Azamgarh', 'Baghpat', 'Bahraich', 'Ballia', 'Balrampur',
        'Banda', 'Barabanki', 'Bareilly', 'Basti', 'Bhadohi', 'Bijnor',
        'Budaun', 'Bulandshahr', 'Chandauli', 'Chitrakoot', 'Deoria', 'Etah',
        'Etawah', 'Farrukhabad', 'Fatehpur', 'Firozabad', 'Gautam Buddh Nagar',
        'Ghaziabad', 'Ghazipur', 'Gonda', 'Gorakhpur', 'Hamirpur', 'Hapur',
        'Hardoi', 'Hathras', 'Jalaun', 'Jaunpur', 'Jhansi', 'Kannauj', 'Kanpur Dehat',
        'Kanpur Nagar', 'Kasganj', 'Kaushambi', 'Kheri', 'Kushinagar', 'Lalitpur',
        'Lucknow', 'Maharajganj', 'Mahoba', 'Mainpuri', 'Mathura', 'Mau',
        'Meerut', 'Mirzapur', 'Moradabad', 'Muzaffarnagar', 'Pilibhit', 'Pratapgarh',
        'Prayagraj', 'Raebareli', 'Rampur', 'Saharanpur', 'Sambhal', 'Sant Kabir Nagar',
        'Shahjahanpur', 'Shamli', 'Shrawasti', 'Siddharthnagar', 'Sitapur',
        'Sonbhadra', 'Sultanpur', 'Unnao', 'Varanasi',
    ],
    'Uttarakhand': [
        'Almora', 'Bageshwar', 'Chamoli', 'Champawat', 'Dehradun', 'Haridwar',
        'Nainital', 'Pauri Garhwal', 'Pithoragarh', 'Rudraprayag', 'Tehri Garhwal',
        'Udham Singh Nagar', 'Uttarkashi',
    ],
    'West Bengal': [
        'Alipurduar', 'Bankura', 'Birbhum', 'Cooch Behar', 'Dakshin Dinajpur',
        'Darjeeling', 'Hooghly', 'Howrah', 'Jalpaiguri', 'Jhargram', 'Kalimpong',
        'Kolkata', 'Malda', 'Murshidabad', 'Nadia', 'North 24 Parganas',
        'Paschim Bardhaman', 'Paschim Medinipur', 'Purba Bardhaman', 'Purba Medinipur',
        'Purulia', 'South 24 Parganas', 'Uttar Dinajpur',
    ],
};

export const INDIA_STATE_OPTIONS = Object.keys(INDIA_STATE_DISTRICT_MAP).map(
    (state) => ({
        value: state,
        label: state,
    }),
);

export const INSTITUTE_TYPE_OPTIONS = [
    { value: 'school', label: 'School' },
    { value: 'madrasa', label: 'Madrasa' },
    { value: 'college', label: 'College' },
    { value: 'tuition_centre', label: 'Tuition centre' },
    { value: 'coaching_centre', label: 'Coaching centre' },
    { value: 'personal_home', label: 'Personal/home' },
    { value: 'business_company', label: 'Business/company' },
    { value: 'others', label: 'Others' },
];

export const CUSTOMER_TYPE_OPTIONS = [
    { value: 'buyer', label: 'Buyer' },
    { value: 'integrator', label: 'Integrator' },
    { value: 'dealer', label: 'Dealer' },
    { value: 'distributor', label: 'Distributor' },
    { value: 'freelancer', label: 'Freelancer' },
];

export const CUSTOMER_KIND_OPTIONS = [
    { value: 'individual', label: 'Individual' },
    { value: 'company', label: 'Company' },
];

export const ACTIVE_INACTIVE_OPTIONS = [
    {value:'NEW', label: 'NEW'},
    { value: 'NOT_REACHABLE', label: 'NOT REACHABLE' },
    { value: 'DETAILS_SHARED', label: 'DETAILS SHARED' },
    { value: 'NOT_INTERESTED', label: 'NOT INTERESTED' },
    { value: 'NOT_ENQUIRED', label: 'NOT ENQUIRED' },
    { value: 'INACTIVE', label: 'INACTIVE' },
];

export const ACTIVE_INACTIVE_FILTER_OPTIONS = [
    { value: '', label: 'All' },
        {value:'NEW', label: 'NEW'},
   { value: 'NOT_REACHABLE', label: 'NOT REACHABLE' },
    { value: 'DETAILS_SHARED', label: 'DETAILS SHARED' },
    { value: 'NOT_INTERESTED', label: 'NOT INTERESTED' },
    { value: 'NOT_ENQUIRED', label: 'NOT ENQUIRED' },
    { value: 'INACTIVE', label: 'INACTIVE' },
];

export const LEAD_STATUS_OPTIONS = [
    { value: LeadStatus.NEW, label: 'New' },
    { value: LeadStatus.WON, label: 'Won' },
    { value: LeadStatus.ON_HOLD, label: 'On Hold' },
    { value: LeadStatus.IN_PROGRESS, label: 'In Progress' },
    { value: LeadStatus.LOST, label: 'Lost' },
];

export const LEAD_STATUS_FILTER_OPTIONS = [
    { value: '', label: 'All' },
    ...LEAD_STATUS_OPTIONS,
];

export const LEAD_LOST_REASON_OPTIONS = [
    { value: 'high_price', label: 'High price' },
    { value: 'not_interested', label: 'Not interested' },
    { value: 'bought_another_brand', label: 'Bought another brand' },
    { value: 'spec_not_met', label: 'Spec not met' },
    { value: 'wrong_enquiry', label: 'Wrong enquiry' },
    { value: 'no_response', label: 'No response' },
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
