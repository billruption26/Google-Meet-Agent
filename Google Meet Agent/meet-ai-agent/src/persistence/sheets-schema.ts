export const ACTION_LOG_SHEET = 'ActionLog';
export const USER_PROFILE_SHEET = 'UserProfile';

export const ACTION_LOG_HEADERS = [
  'action_id',
  'meeting_id',
  'meeting_title',
  'meeting_date',
  'action_type',
  'action_title',
  'trigger_quote',
  'status',
  'actioned_at',
  'confidence_score',
];

export const USER_PROFILE_HEADERS = [
  'user_email',
  'total_meetings',
  'integrations_enabled',
  'last_active_at',
];
