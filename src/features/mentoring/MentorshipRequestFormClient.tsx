"use client";

import {
  MentorshipRequestForm,
  type MentorshipRequestFormProps,
} from "@/components/forms/MentorshipRequestForm";

export function MentorshipRequestFormClient(
  props: MentorshipRequestFormProps
) {
  return <MentorshipRequestForm {...props} />;
}
