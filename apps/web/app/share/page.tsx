import type { Metadata } from "next";
import {
  DEFAULT_CUBE_EVENT,
  isCubeEvent,
} from "@cubetimer/shared";

import ShareResult from "../../components/ShareResult";

export const metadata: Metadata = {
  title: "Solve Result",
  description: "A CubePace solve result with time, scramble, and PB status.",
  robots: {
    index: false,
    follow: false,
  },
};

type ShareSearchParams = {
  [key: string]: string | string[] | undefined;
};

function readParam(
  searchParams: ShareSearchParams,
  key: string,
): string | undefined {
  const value = searchParams[key];
  return Array.isArray(value) ? value[0] : value;
}

export default function SharePage({
  searchParams = {},
}: {
  searchParams?: ShareSearchParams;
}) {
  const rawEvent = readParam(searchParams, "event");
  const event = isCubeEvent(rawEvent) ? rawEvent : DEFAULT_CUBE_EVENT;
  const scramble = readParam(searchParams, "scramble") ?? "";
  const rawTime = readParam(searchParams, "time");
  const parsedTime =
    rawTime !== undefined && rawTime !== "" ? Number(rawTime) : Number.NaN;
  const timeMs = Number.isFinite(parsedTime) ? Math.max(0, parsedTime) : null;
  const isDnf = readParam(searchParams, "dnf") === "1" || timeMs === null;
  const isPb = readParam(searchParams, "pb") === "1";

  return (
    <ShareResult
      event={event}
      scramble={scramble}
      timeMs={isDnf ? null : timeMs}
      isPb={isPb}
    />
  );
}
