"use client";

import { useState, type FormEvent } from "react";

import { useAuth } from "./AuthProvider";

const EMAIL = "support@cubepace.com";

type Category = "feedback" | "bug" | "feature";
type Status = { type: "success" | "error"; text: string } | null;

export default function FeedbackForm() {
  const { configured, supabase, user, loading } = useAuth();
  const [category, setCategory] = useState<Category>("feedback");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  if (!configured) {
    return (
      <p className="feedbackNotice">
        The in-app feedback form is not configured yet. Email{" "}
        <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
      </p>
    );
  }

  if (loading) {
    return <p className="feedbackNotice">Checking sign-in...</p>;
  }

  if (!user) {
    return (
      <div className="feedbackNotice">
        <p>Sign in with Google to send feedback directly from CubePace.</p>
        <p className="feedbackHint">
          Sign-in is required to prevent anonymous spam and abuse.
        </p>
      </div>
    );
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || submitting) {
      return;
    }

    const trimmed = message.trim();
    if (trimmed.length === 0) {
      setStatus({
        type: "error",
        text: "Please enter a message.",
      });
      return;
    }

    setSubmitting(true);
    setStatus(null);
    const { error } = await supabase.from("feedback").insert({
      user_id: user.id,
      category,
      message: trimmed,
    });

    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setMessage("");
      setStatus({
        type: "success",
        text: "Thanks! Your feedback was sent.",
      });
    }
    setSubmitting(false);
  };

  return (
    <form className="feedbackForm" onSubmit={submit}>
      <div className="feedbackField">
        <label htmlFor="feedback-category" className="label">
          Topic
        </label>
        <select
          id="feedback-category"
          className="eventSelect feedbackSelect"
          value={category}
          onChange={(changeEvent) =>
            setCategory(changeEvent.target.value as Category)
          }
          disabled={submitting}
        >
          <option value="feedback">General feedback</option>
          <option value="bug">Bug report</option>
          <option value="feature">Feature request</option>
        </select>
      </div>

      <div className="feedbackField">
        <label htmlFor="feedback-message" className="label">
          Message
        </label>
        <textarea
          id="feedback-message"
          className="feedbackTextarea"
          value={message}
          onChange={(changeEvent) => setMessage(changeEvent.target.value)}
          placeholder="Tell us what happened, what you expected, or what would make CubePace better..."
          rows={6}
          maxLength={4000}
          required
          disabled={submitting}
        />
        <span className="feedbackCount">{message.length}/4000</span>
      </div>

      <div className="feedbackFooter">
        <button
          type="submit"
          className="feedbackSubmit"
          disabled={submitting || message.trim().length === 0}
        >
          {submitting ? "Sending..." : "Send feedback"}
        </button>
        <a className="feedbackEmailLink" href={`mailto:${EMAIL}`}>
          Or email {EMAIL}
        </a>
      </div>

      {status ? (
        <p
          className={`feedbackStatus ${status.type}`}
          role={status.type === "error" ? "alert" : "status"}
        >
          {status.text}
        </p>
      ) : null}
    </form>
  );
}
