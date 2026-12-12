export const ROLES = {
  STUDENT: "student",
  MANAGER: "manager",
  ADMIN: "admin",
  FACULTY: "faculty",
  OPERATIONS_MANAGER: "operations_manager",
  ACADEMIC_MANAGER: "academic_manager",
  MEDIA_MANAGER: "media_manager",
  PURCHASE_MANAGER: "purchase_manager",
  SALES_EXECUTIVE: "sales_executive",
  HR: "hr"
}

// Every non-student role. Derived from ROLES so any future role is
// automatically included without needing a separate edit here.
export const STAFF_ROLES = Object.values(ROLES).filter((r) => r !== ROLES.STUDENT);

// Staff roles that get a personal "My Attendance"/"My Leaves" self-service view.
// Admin is excluded since they already manage everyone via the admin pages.
export const SELF_ATTENDANCE_ROLES = STAFF_ROLES.filter((r) => r !== ROLES.ADMIN);

export const imageCategories = [
  { value: "nature & landscapes", label: "nature & landscapes" },
  { value: "wildlife & animals", label: "wildlife & animals" },
  { value: "people & portraits", label: "people & portraits" },
  { value: "business & work", label: "business & work" },
  { value: "technology & gadgets", label: "technology & gadgets" },
  { value: "architecture & buildings", label: "architecture & buildings" },
  { value: "food & drinks", label: "food & drinks" },
  { value: "health & fitness", label: "health & fitness" },
  { value: "sports & recreation", label: "sports & recreation" },
  { value: "fashion & style", label: "fashion & style" },
  { value: "travel & adventure", label: "travel & adventure" },
  { value: "education & learning", label: "education & learning" },
  { value: "art & creativity", label: "art & creativity" },
  { value: "music & entertainment", label: "music & entertainment" },
  { value: "science & medicine", label: "science & medicine" },
  { value: "history & culture", label: "history & culture" },
  { value: "abstract & textures", label: "abstract & textures" },
  { value: "transportation & vehicles", label: "transportation & vehicles" },
  { value: "holidays & celebrations", label: "holidays & celebrations" }
];


export const imageTags = [
  { value: "nature", label: "nature" },
  { value: "landscape", label: "landscape" },
  { value: "forest", label: "forest" },
  { value: "mountains", label: "mountains" },
  { value: "beach", label: "beach" },
  { value: "sunset", label: "sunset" },
  { value: "sky", label: "sky" },
  { value: "river", label: "river" },
  { value: "ocean", label: "ocean" },
  { value: "desert", label: "desert" },
  { value: "wildlife", label: "wildlife" },
  { value: "animals", label: "animals" },
  { value: "birds", label: "birds" },
  { value: "pets", label: "pets" },
  { value: "cats", label: "cats" },
  { value: "dogs", label: "dogs" },
  { value: "fish", label: "fish" },
  { value: "reptiles", label: "reptiles" },
  { value: "people", label: "people" },
  { value: "portraits", label: "portraits" },
  { value: "family", label: "family" },
  { value: "friends", label: "friends" },
  { value: "children", label: "children" },
  { value: "couples", label: "couples" },
  { value: "elderly", label: "elderly" },
  { value: "selfie", label: "selfie" },
  { value: "business", label: "business" },
  { value: "work", label: "work" },
  { value: "office", label: "office" },
  { value: "teamwork", label: "teamwork" },
  { value: "meeting", label: "meeting" },
  { value: "corporate", label: "corporate" },
  { value: "startup", label: "startup" },
  { value: "technology", label: "technology" },
  { value: "gadgets", label: "gadgets" },
  { value: "AI", label: "AI" },
  { value: "robotics", label: "robotics" },
  { value: "laptop", label: "laptop" },
  { value: "smartphone", label: "smartphone" },
  { value: "coding", label: "coding" },
  { value: "programming", label: "programming" },
  { value: "architecture", label: "architecture" },
  { value: "buildings", label: "buildings" },
  { value: "cityscape", label: "cityscape" },
  { value: "skyscraper", label: "skyscraper" },
  { value: "bridge", label: "bridge" },
  { value: "house", label: "house" },
  { value: "interior", label: "interior" },
  { value: "exterior", label: "exterior" },
  { value: "food", label: "food" },
  { value: "drinks", label: "drinks" },
  { value: "coffee", label: "coffee" },
  { value: "dessert", label: "dessert" },
  { value: "healthy", label: "healthy" },
  { value: "vegan", label: "vegan" },
  { value: "dining", label: "dining" },
  { value: "cooking", label: "cooking" },
  { value: "health", label: "health" },
  { value: "fitness", label: "fitness" },
  { value: "yoga", label: "yoga" },
  { value: "gym", label: "gym" },
  { value: "workout", label: "workout" },
  { value: "running", label: "running" },
  { value: "meditation", label: "meditation" },
  { value: "sports", label: "sports" },
  { value: "football", label: "football" },
  { value: "basketball", label: "basketball" },
  { value: "tennis", label: "tennis" },
  { value: "cycling", label: "cycling" },
  { value: "swimming", label: "swimming" },
  { value: "hiking", label: "hiking" },
  { value: "fashion", label: "fashion" },
  { value: "style", label: "style" },
  { value: "clothing", label: "clothing" },
  { value: "accessories", label: "accessories" },
  { value: "makeup", label: "makeup" },
  { value: "models", label: "models" },
  { value: "trendy", label: "trendy" },
  { value: "travel", label: "travel" },
  { value: "adventure", label: "adventure" },
  { value: "tourism", label: "tourism" },
  { value: "backpacking", label: "backpacking" },
  { value: "roadtrip", label: "roadtrip" },
  { value: "vacation", label: "vacation" },
  { value: "explore", label: "explore" },
  { value: "education", label: "education" },
  { value: "learning", label: "learning" },
  { value: "books", label: "books" },
  { value: "students", label: "students" },
  { value: "classroom", label: "classroom" },
  { value: "graduation", label: "graduation" },
  { value: "knowledge", label: "knowledge" },
  { value: "art", label: "art" },
  { value: "creativity", label: "creativity" },
  { value: "painting", label: "painting" },
  { value: "drawing", label: "drawing" },
  { value: "sculpture", label: "sculpture" },
  { value: "digital art", label: "digital art" },
  { value: "illustration", label: "illustration" },
  { value: "music", label: "music" },
  { value: "entertainment", label: "entertainment" },
  { value: "concert", label: "concert" },
  { value: "guitar", label: "guitar" },
  { value: "piano", label: "piano" },
  { value: "DJ", label: "DJ" },
  { value: "festival", label: "festival" },
  { value: "science", label: "science" },
  { value: "medicine", label: "medicine" },
  { value: "laboratory", label: "laboratory" },
  { value: "doctor", label: "doctor" },
  { value: "nurse", label: "nurse" },
  { value: "microscope", label: "microscope" },
  { value: "DNA", label: "DNA" },
  { value: "history", label: "history" },
  { value: "culture", label: "culture" },
  { value: "monuments", label: "monuments" },
  { value: "ancient", label: "ancient" },
  { value: "traditional", label: "traditional" },
  { value: "heritage", label: "heritage" },
  { value: "abstract", label: "abstract" },
  { value: "textures", label: "textures" },
  { value: "patterns", label: "patterns" },
  { value: "geometric", label: "geometric" },
  { value: "colorful", label: "colorful" },
  { value: "transportation", label: "transportation" },
  { value: "vehicles", label: "vehicles" },
  { value: "car", label: "car" },
  { value: "bike", label: "bike" },
  { value: "train", label: "train" },
  { value: "plane", label: "plane" },
  { value: "ship", label: "ship" },
  { value: "holidays", label: "holidays" },
  { value: "celebrations", label: "celebrations" },
  { value: "Christmas", label: "Christmas" },
  { value: "New Year", label: "New Year" },
  { value: "Halloween", label: "Halloween" },
  { value: "Easter", label: "Easter" },
  { value: "wedding", label: "wedding" },
  { value: "birthday", label: "birthday" }
];

export const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];


export const weekDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const PHASE_STATUS = {
  NOT_STARTED: 'not_started',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  REJECTED: 'rejected'
};

// Mirrors server/model/Bills.js BILL_STATUS
export const BILL_STATUS = {
  DRAFT: 'draft',
  PAID: 'paid',
  UNPAID: 'unpaid',
  MIGRATION_CLOSED: 'migration_closed',
  VOIDED: 'voided',
};

export const BILL_STATUS_TAGS = {
  [BILL_STATUS.DRAFT]: { label: 'Draft', color: 'default' },
  [BILL_STATUS.PAID]: { label: 'Paid', color: 'green' },
  [BILL_STATUS.UNPAID]: { label: 'Unpaid', color: 'orange' },
  [BILL_STATUS.MIGRATION_CLOSED]: { label: 'Closed', color: 'red' },
  [BILL_STATUS.VOIDED]: { label: 'Cancelled', color: 'red' },
};

// Issued bills that were cancelled afterwards (course migration / reversed fee
// collection) — never payable, never deletable
export const CANCELLED_BILL_STATUSES = [BILL_STATUS.MIGRATION_CLOSED, BILL_STATUS.VOIDED];

export const age_categories = [
  { label: "5 - 7 Years", value: "5_7_years" },
  { label: "8 - 14 Years", value: "7_8_years" },
  { label: "15+ Years", value: "15+_years" },
  { label: "Professional", value: "professional" },
  { label: "Diploma", value: "dimploma" },
]

export const closing_remarks = [
  { label: "Not Interested", value: "not_interested" },
  { label: "Budget Constraints", value: "budget_constraints" },
  { label: "Found Another Institute", value: "found_another_institute" },
  { label: "Relocated", value: "relocated" },
  { label: "Timing Issues", value: "timing_issues" },
  { label: "Other", value: "other" }
]

export const foundUsOptions = [{ label: "Social Media", value: "Social Media" },
{ label: "Walk-in", value: "Walk-in" },
{ label: "Referral", value: "Referral" },
{ label: "Google Maps", value: "Google Maps" }];
export const classPreferenceOptions = [{ label: "Weekday", value: "Weekday" }, { label: "Weekend", value: "Weekend" }];

// Edit Enquiry → Enrolled: create the student via Add Student, or only mark the enquiry enrolled
export const ENQUIRY_ENROLL_MODES = Object.freeze({ REGISTER: "register", WITHOUT_REGISTRATION: "withoutRegistration" });

export const EnquiryModeOptions = [{ label: "Walk-in", value: "Walk-in" }, { label: "Call", value: "Call" }, { label: "Online", value: "Online" }];

export const demoStatuses = [
  { label: "Scheduled", value: "Scheduled" },
  { label: "Completed", value: "Completed" },
  { label: "Cancelled", value: "Cancelled" },
  { label: "Rescheduled", value: "Rescheduled" },
];

export const feeOptions = [
  { label: "One Time", value: "single" },
  { label: "Partial", value: "partial" },
  { label: "Installments", value: "monthly" },
]

export const paymentMethods = [
  { label: 'Cash', value: 'cash' },
  { label: 'Bank Transfer', value: 'bank_transfer' },
  { label: 'Card', value: 'card' },
  { label: 'Cheque', value: 'cheque' },
  { label: 'Wallet', value: 'wallet' },
]
// Payment methods with no external reference — the transaction ID field is hidden for these.
export const METHODS_WITHOUT_TXN_ID = ['cash'];
export const TASK_PRIORITY = [
  { label: "Urgent", value: "Urgent" },
  { label: "Normal", value: "Normal" },
];

export const TASK_STATUS = [
  { label: "All", value: "All" },
  { label: "Pending", value: "Pending" },
  { label: "Completed", value: "Completed" },
];

export const SINGLE_FEE_DISCOUNT = 1000

export const ADMIN_CENTER_SELECTOR_EXCLUSION_ROUTES = [
  "/manager/tasks",
  "/manager/holidays",
  "/manager/notifications",
  "/manager/inventory-items",
  "/admin/users",
  "/admin/centers",
  "/admin/payment-links",
  "/admin/blog-posts",
  "/admin/newsletters",
  "/admin/shop-items",
  "/admin/art-works",
  "/admin/student-of-the-week",
  "/admin/latest-videos",
  "/admin/courses",
  /^\/manager\/final-project\/student(\/.*)?$/,
  "/manager/expenses",
  "/manager/ledgers"
]

export const ADMIN_TITLE_BUTTONS_EXCLUSION_ROUTES = [
  "/manager/holidays",
  "/manager/inventory-items",
  // Admin content pages: show Add/other title buttons without requiring center selection
  "/admin/users",
  "/admin/centers",
  "/admin/payment-links",
  "/admin/blog-posts",
  "/admin/newsletters",
  "/admin/shop-items",
  "/admin/art-works",
  "/admin/student-of-the-week",
  "/admin/latest-videos",
  "/admin/syllabus-gallery",
  "/admin/courses",
  "/manager/attendance-register",
  "/manager/tasks",
  "/manager/expenses",
  "/manager/ledgers",
  "/manager/reports/financial",
  // Bill form has its own center select for admins
  "/manager/bills"
]

export const GLOBAL_USER_ROLES = [
  ROLES.ADMIN,
  ROLES.OPERATIONS_MANAGER,
  ROLES.ACADEMIC_MANAGER,
  ROLES.MEDIA_MANAGER,
  ROLES.PURCHASE_MANAGER,
  ROLES.SALES_EXECUTIVE,
  ROLES.HR
]

// Roles that can view weekly batch capacity (matches the server check)
export const BATCH_CAPACITY_ROLES = [
  ROLES.ADMIN,
  ROLES.ACADEMIC_MANAGER,
  ROLES.OPERATIONS_MANAGER,
  ROLES.MANAGER,
]

export const DIPLOMA_APPLY_URL = "https://app.schoolofathens.art/diploma/apply"

// Open-ended course grouping (level1, level2, ...). Pickers show this level
// by default and reveal the rest via a "View all" action.
export const DEFAULT_COURSE_LEVEL = "level1"

// Fallback used before a course is selected / for courses saved before this
// field existed. Mirrors the schema default in server/model/Courses.js.
export const DEFAULT_NUMBER_OF_INSTALLMENTS = 6

// Login password given to every newly created student; admins can change it from the student edit modal.
export const DEFAULT_STUDENT_PASSWORD = "123"

// Standard student deactivation reasons shown in the Deactivate Student modal.
// "other" reveals a free-text field for a custom reason.
export const STUDENT_DEACTIVATION_REASONS = [
  { label: "Course Completed", value: "course_completed" },
  { label: "Fee Non-Payment", value: "fee_non_payment" },
  { label: "Personal Reasons", value: "personal_reasons" },
  { label: "Relocated", value: "relocated" },
  { label: "Disciplinary Action", value: "disciplinary_action" },
  { label: "Not Interested / Discontinued", value: "discontinued" },
  { label: "Other", value: "other" },
]