alter table public.feedback
  drop constraint if exists feedback_message_check;

alter table public.feedback
  add constraint feedback_message_check
  check (char_length(message) between 1 and 4000);
