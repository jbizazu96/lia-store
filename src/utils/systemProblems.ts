import {sentenceLabel} from "@/utils/adminOrders";
import type {AdminOperationsOverview} from "@/types/adminWorkspace";

export type AppProblemReport = AdminOperationsOverview["errors"][number];

export interface AppProblem {
  key: string;
  title: string;
  /** Where it happened, such as "Android app" or "Website". */
  place: string;
  /** Newest first. */
  reports: AppProblemReport[];
}

/** The areas the apps report as serious, in plain words. */
const TITLES: Record<string, string> = {
  "native.startup": "The app had trouble starting",
  "hosted.blank_screen": "A blank screen was shown",
  "hosted.resource_load": "Part of a page didn’t load",
  "browser.unhandled_error": "Something on a page stopped working",
  "browser.unhandled_rejection": "Something failed in the background",
  "react.route_error_boundary": "A page crashed",
};

/* "capacitor-" is the old customer app, in reports from before it was removed. */
const PLACES: Record<string, string> = {
  "capacitor-ios": "iPhone app",
  "capacitor-android": "Android app",
  web: "Website",
};

const time = (report: AppProblemReport) => report.createdAt ? Date.parse(report.createdAt) : 0;

/** Puts repeats of the same problem together, the most recently seen first. */
export function groupAppProblems(reports: AppProblemReport[]): AppProblem[] {
  const groups = new Map<string, AppProblem>();
  for (const report of [...reports].sort((a, b) => time(b) - time(a))) {
    const area = report.area ?? "";
    const place = PLACES[report.platform ?? ""] ?? sentenceLabel((report.platform ?? "").replaceAll("-", " ") || "Unknown device");
    const key = `${area}:${place}`;
    const group = groups.get(key);
    if (group) group.reports.push(report);
    else groups.set(key, {key, title: TITLES[area] ?? sentenceLabel(area.replaceAll(".", " ") || "Unknown problem"), place, reports: [report]});
  }
  return [...groups.values()];
}
