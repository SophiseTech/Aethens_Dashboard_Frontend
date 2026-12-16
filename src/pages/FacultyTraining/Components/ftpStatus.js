// Display metadata for FTP task statuses. Shared by the faculty view and the manager views.
export const TASK_STATUS = {
  pending: { label: "Pending", color: "blue" },
  submitted: { label: "In review", color: "processing" },
  rework: { label: "Rework", color: "orange" },
  approved: { label: "Approved", color: "green" },
  skipped: { label: "Skipped", color: "default" },
};

// Accent colours for the faculty task cards (left border and badges).
export const TASK_ACCENT = {
  pending: "#1677ff",
  submitted: "#722ed1",
  rework: "#fa8c16",
  approved: "#52c41a",
  skipped: "#bfbfbf",
  overdue: "#cf1322",
};

export const PROGRAM_STATUS = {
  not_started: { label: "Not started", color: "default" },
  in_progress: { label: "In progress", color: "blue" },
  completed: { label: "Completed", color: "green" },
};

export const REVIEWER_ROLE_LABELS = {
  manager: "Center manager",
  operations_manager: "Operations manager",
  academic_manager: "Academic manager",
  hr: "HR",
  admin: "Admin",
};

export const LOG_EVENT_LABELS = {
  program_created: "Programme created",
  program_started: "Programme started",
  task_assigned: "Task assigned",
  task_submitted: "Task submitted",
  task_resubmitted: "Task resubmitted",
  review_notified: "Reviewers notified",
  review_approved: "Sign-off recorded",
  task_approved: "Task approved",
  task_rejected: "Task rejected",
  task_skipped: "Task skipped",
  skip_reverted: "Skip reverted",
  reminder_sent: "Reminder sent",
  review_reminder_sent: "Review reminder sent",
  program_completed: "Programme completed",
  template_created: "Template created",
  template_edited: "Template edited",
  template_deactivated: "Template deactivated",
};
