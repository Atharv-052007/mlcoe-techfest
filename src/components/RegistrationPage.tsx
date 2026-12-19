"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { usePageTransition } from "@/components/PageTransition";
import { getLenisInstance } from "@/lib/scroll";
import {
  competitionCount,
  events,
  eventCategoryOptions,
  programmeOptions,
  site,
  yearOptions,
  type Competition,
  type EventCategory,
  type StudentProgramme,
  type StudentYear,
} from "@/lib/site";
import styles from "./RegistrationPage.module.css";

type StudentDraft = {
  uid: string;
  fullName: string;
  institute: string;
  year: StudentYear | "";
  programme: StudentProgramme | "";
  otherProgramme: string;
  branch: string;
  mobile: string;
};

type SubmittedSummary = {
  referenceCode: string;
  categoryLabel: string;
  competition: Competition;
  students: StudentDraft[];
  paymentFileName: string | null;
  paymentFileSize: number | null;
};

type ErrorMap = Record<string, string>;

const MAX_PAYMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/heic",
  "image/heif",
]);
const ALLOWED_EXTENSIONS = /\.(png|jpe?g|webp|heic|heif)$/i;
const MOBILE_REGEX = /^\d{10}$/;
const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const PORTRAIT_POSITION_CLASS: Record<string, string> = {
  trivia: styles.posTrivia,
  genai: styles.posGenai,
  ce: styles.posCe,
  aiml: styles.posAiml,
  it: styles.posIt,
  entc: styles.posEntc,
  eggverse: styles.posEggverse,
};

function createEmptyStudent(uid: string): StudentDraft {
  return {
    uid,
    fullName: "",
    institute: "",
    year: "",
    programme: "",
    otherProgramme: "",
    branch: "",
    mobile: "",
  };
}

function getNextStudentUid(existing: StudentDraft[]): string {
  let maxId = 0;
  for (const item of existing) {
    const parsed = Number.parseInt(item.uid.replace("student-", ""), 10);
    if (!Number.isNaN(parsed) && parsed > maxId) {
      maxId = parsed;
    }
  }
  return `student-${maxId + 1}`;
}

function resizeStudents(
  current: StudentDraft[],
  targetCount: number,
): StudentDraft[] {
  const safeCount = Math.max(1, targetCount);
  if (current.length === safeCount) {
    return current;
  }
  if (current.length > safeCount) {
    return current.slice(0, safeCount);
  }
  const next = [...current];
  while (next.length < safeCount) {
    next.push(createEmptyStudent(getNextStudentUid(next)));
  }
  return next;
}

function clampStudentsForCompetition(
  current: StudentDraft[],
  competition: Competition,
): StudentDraft[] {
  const target = Math.min(
    Math.max(current.length, competition.minTeam),
    competition.maxTeam,
  );
  return resizeStudents(current, target);
}

function findCompetition(id?: string): Competition | null {
  if (!id) return null;
  return events.find((item) => item.id === id) ?? null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTwoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

function isStudentComplete(student: StudentDraft): boolean {
  const hasProgramme =
    Boolean(student.programme) &&
    (student.programme !== "Others" || student.otherProgramme.trim().length > 0);
  return (
    student.fullName.trim().length >= 2 &&
    student.institute.trim().length > 0 &&
    Boolean(student.year) &&
    hasProgramme &&
    student.branch.trim().length > 0 &&
    MOBILE_REGEX.test(student.mobile)
  );
}

function validatePaymentFile(file: File): string | null {
  const mime = file.type.toLowerCase();
  const isAllowedImage =
    ALLOWED_MIME_TYPES.has(mime) ||
    (mime.startsWith("image/") && mime !== "image/svg+xml") ||
    ((mime === "" || mime === "application/octet-stream") &&
      ALLOWED_EXTENSIONS.test(file.name));

  if (!isAllowedImage) {
    return "Upload a valid image file (PNG, JPG, WebP, or HEIC).";
  }
  if (file.size > MAX_PAYMENT_BYTES) {
    return "Payment screenshot must be 5 MB or smaller.";
  }
  return null;
}

function generateReferenceCode(): string {
  const bytes = new Uint8Array(6);
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.getRandomValues === "function"
  ) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = "";
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
  }
  return `TZ27-${suffix}`;
}

function getFixedTeamStampLabel(competition: Competition): string {
  if (competition.minTeam === 2) {
    return "FIXED PAIR · 2 STUDENTS";
  }
  if (competition.minTeam === 4) {
    return "FIXED SQUAD · 4 STUDENTS";
  }
  return `FIXED TEAM · ${competition.minTeam} STUDENTS`;
}

export default function RegistrationPage() {
  const { navigate } = usePageTransition();

  const [eventCategory, setEventCategory] = useState<EventCategory | "">("");
  const [competitionId, setCompetitionId] = useState<string>("");
  const [students, setStudents] = useState<StudentDraft[]>(() => [
    createEmptyStudent("student-1"),
  ]);
  const [paymentFile, setPaymentFile] = useState<File | null>(null);
  const [paymentPreviewUrl, setPaymentPreviewUrl] = useState<string | null>(
    null,
  );
  const [previewLoadError, setPreviewLoadError] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [errors, setErrors] = useState<ErrorMap>({});
  const [submitted, setSubmitted] = useState<SubmittedSummary | null>(null);
  const [copiedRefCode, setCopiedRefCode] = useState(false);

  const pageRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const copyTimerRef = useRef<number>(0);

  // Revoke preview object URL and clear copy timer on unmount.
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = 0;
      }
    };
  }, []);

  const handleBackToFestival = () => {
    navigate("/", {
      label: "TECHZEST '27",
      sublabel: "MLCOE · 12 & 13 FEB 2027",
    });
  };

  const scrollPageToTop = () => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const lenis = getLenisInstance();
    if (lenis) {
      lenis.scrollTo(0, { immediate: reduced });
    } else {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    }
  };

  const availableCompetitions = eventCategory
    ? events.filter((item) => item.category === eventCategory)
    : [];

  const selectedCategoryOption = eventCategory
    ? eventCategoryOptions.find((option) => option.value === eventCategory) ??
      null
    : null;

  const selectedCompetition = findCompetition(competitionId);
  const activeDossierCompetition = submitted?.competition ?? selectedCompetition;
  const isFreeCompetition = Boolean(selectedCompetition?.isFree);
  const hasVariableTeamSize = Boolean(
    selectedCompetition &&
      selectedCompetition.minTeam < selectedCompetition.maxTeam,
  );
  const hasFixedTeamSize = Boolean(
    selectedCompetition &&
      selectedCompetition.minTeam === selectedCompetition.maxTeam,
  );

  const teamSizeOptions: number[] =
    selectedCompetition && hasVariableTeamSize
      ? Array.from(
          {
            length:
              selectedCompetition.maxTeam - selectedCompetition.minTeam + 1,
          },
          (_, idx) => selectedCompetition.minTeam + idx,
        )
      : [];

  const leadInstitute = students[0]?.institute.trim() ?? "";
  const errorCount = Object.keys(errors).length;

  const completedStudentsCount = students.filter(isStudentComplete).length;
  const step1Complete = Boolean(
    submitted || (eventCategory && selectedCompetition),
  );
  const step2Complete = Boolean(
    submitted ||
      (students.length > 0 && completedStudentsCount === students.length),
  );
  const step3Complete = Boolean(
    submitted || paymentFile || isFreeCompetition,
  );

  const clearErrorKey = (key: string) => {
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const pruneStudentErrors = (retainedStudents: StudentDraft[]) => {
    const retainedUids = new Set(retainedStudents.map((item) => item.uid));
    setErrors((prevErrors) => {
      let changed = false;
      const cleaned: ErrorMap = {};
      for (const [key, value] of Object.entries(prevErrors)) {
        const [prefix] = key.split(":");
        if (prefix.startsWith("student-") && !retainedUids.has(prefix)) {
          changed = true;
          continue;
        }
        cleaned[key] = value;
      }
      return changed ? cleaned : prevErrors;
    });
  };

  const replacePaymentFile = (file: File | null) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    if (!file) {
      setPaymentFile(null);
      setPaymentPreviewUrl(null);
      setPreviewLoadError(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextUrl;
    setPaymentFile(file);
    setPaymentPreviewUrl(nextUrl);
    setPreviewLoadError(false);
    clearErrorKey("paymentProof");
  };

  const handleCategoryChange = (nextCategory: EventCategory | "") => {
    setEventCategory(nextCategory);
    clearErrorKey("eventCategory");
    clearErrorKey("competitionId");

    if (!nextCategory) {
      setCompetitionId("");
      return;
    }

    const matching = events.filter((item) => item.category === nextCategory);
    if (matching.length === 1) {
      const onlyComp = matching[0];
      const clamped = clampStudentsForCompetition(students, onlyComp);
      setCompetitionId(onlyComp.id);
      if (clamped !== students) {
        setStudents(clamped);
        pruneStudentErrors(clamped);
      }
      if (onlyComp.isFree) {
        clearErrorKey("paymentProof");
      }
      return;
    }

    const stillValid = matching.some((item) => item.id === competitionId);
    if (!stillValid) {
      setCompetitionId("");
    }
  };

  const handleCompetitionChange = (nextCompId: string) => {
    setCompetitionId(nextCompId);
    clearErrorKey("competitionId");

    const comp = findCompetition(nextCompId);
    if (!comp) return;

    const clamped = clampStudentsForCompetition(students, comp);
    if (clamped !== students) {
      setStudents(clamped);
      pruneStudentErrors(clamped);
    }
    if (comp.isFree) {
      clearErrorKey("paymentProof");
    }
  };

  const handleSetTeamSize = (count: number) => {
    const next = resizeStudents(students, count);
    setStudents(next);
    pruneStudentErrors(next);
  };

  const handleAddStudent = () => {
    if (!selectedCompetition || students.length >= selectedCompetition.maxTeam) {
      return;
    }
    setStudents((prev) => [
      ...prev,
      createEmptyStudent(getNextStudentUid(prev)),
    ]);
  };

  const handleRemoveStudent = (indexToRemove: number) => {
    if (
      !selectedCompetition ||
      students.length <= selectedCompetition.minTeam ||
      indexToRemove < selectedCompetition.minTeam
    ) {
      return;
    }

    const next = students.filter((_, idx) => idx !== indexToRemove);
    setStudents(next);
    pruneStudentErrors(next);
  };

  const updateStudentField = <K extends keyof Omit<StudentDraft, "uid">>(
    index: number,
    field: K,
    value: StudentDraft[K],
  ) => {
    const uid = students[index]?.uid;
    setStudents((prev) =>
      prev.map((student, idx) => {
        if (idx !== index) return student;
        if (field === "programme" && value !== "Others") {
          return {
            ...student,
            programme: value as StudentProgramme | "",
            otherProgramme: "",
          };
        }
        return { ...student, [field]: value };
      }),
    );

    if (uid) {
      clearErrorKey(`${uid}:${field}`);
      if (field === "programme" && value !== "Others") {
        clearErrorKey(`${uid}:otherProgramme`);
      }
    }
  };

  const handleYearKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    studentIndex: number,
    optionIndex: number,
  ) => {
    let targetIndex = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      targetIndex = (optionIndex + 1) % yearOptions.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      targetIndex = (optionIndex - 1 + yearOptions.length) % yearOptions.length;
    }
    if (targetIndex < 0) return;

    event.preventDefault();
    const nextYear = yearOptions[targetIndex];
    updateStudentField(studentIndex, "year", nextYear);
    const siblings =
      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
        '[role="radio"]',
      );
    siblings?.[targetIndex]?.focus();
  };

  const handleCopyInstituteFromLead = (index: number) => {
    const firstInstitute = students[0]?.institute ?? "";
    if (!firstInstitute.trim()) return;
    updateStudentField(index, "institute", firstInstitute);
  };

  const processIncomingFile = (file: File | null | undefined) => {
    if (!file) return;
    const validationError = validatePaymentFile(file);
    if (validationError) {
      setErrors((prev) => ({ ...prev, paymentProof: validationError }));
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }
    replacePaymentFile(file);
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    processIncomingFile(event.target.files?.[0]);
  };

  const handleDropZoneDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isDraggingFile) {
      setIsDraggingFile(true);
    }
  };

  const handleDropZoneDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    setIsDraggingFile(false);
  };

  const handleDropZoneDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingFile(false);
    processIncomingFile(event.dataTransfer.files?.[0]);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: ErrorMap = {};
    let firstErrorElementId: string | null = null;
    const recordError = (key: string, message: string, elementId: string) => {
      nextErrors[key] = message;
      if (!firstErrorElementId) {
        firstErrorElementId = elementId;
      }
    };

    if (!eventCategory) {
      recordError(
        "eventCategory",
        "Select the event category you are participating in.",
        "reg-event-category",
      );
    }

    if (!selectedCompetition) {
      recordError(
        "competitionId",
        "Select the competition you want to register for.",
        "reg-competition",
      );
    }

    students.forEach((student, index) => {
      const uid = student.uid;
      if (student.fullName.trim().length < 2) {
        recordError(
          `${uid}:fullName`,
          "Enter the student's full name as required on the certificate.",
          `reg-student-${index}-fullName`,
        );
      }
      if (!student.institute.trim()) {
        recordError(
          `${uid}:institute`,
          "Enter the name of the institute.",
          `reg-student-${index}-institute`,
        );
      }
      if (!student.year) {
        recordError(
          `${uid}:year`,
          "Select the student's academic year.",
          `reg-student-${index}-year`,
        );
      }
      if (!student.programme) {
        recordError(
          `${uid}:programme`,
          "Select the student's programme.",
          `reg-student-${index}-programme`,
        );
      } else if (
        student.programme === "Others" &&
        !student.otherProgramme.trim()
      ) {
        recordError(
          `${uid}:otherProgramme`,
          "Specify the student's programme.",
          `reg-student-${index}-otherProgramme`,
        );
      }
      if (!student.branch.trim()) {
        recordError(
          `${uid}:branch`,
          "Enter the branch or department.",
          `reg-student-${index}-branch`,
        );
      }
      if (!MOBILE_REGEX.test(student.mobile)) {
        recordError(
          `${uid}:mobile`,
          "Enter a valid 10-digit WhatsApp mobile number.",
          `reg-student-${index}-mobile`,
        );
      }
    });

    if (!isFreeCompetition && !paymentFile) {
      recordError(
        "paymentProof",
        "Attach a screenshot of your payment (PNG, JPG, WebP, or HEIC up to 5 MB).",
        "reg-payment-proof",
      );
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const targetId = firstErrorElementId;
      if (targetId) {
        requestAnimationFrame(() => {
          const targetEl = pageRef.current?.querySelector<HTMLElement>(
            `#${CSS.escape(targetId)}`,
          );
          if (!targetEl) return;
          const reduced = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;
          const lenis = getLenisInstance();
          if (lenis) {
            lenis.scrollTo(targetEl, { offset: -120, immediate: reduced });
          } else {
            targetEl.scrollIntoView({
              behavior: reduced ? "auto" : "smooth",
              block: "center",
            });
          }
          targetEl.focus({ preventScroll: true });
        });
      }
      return;
    }

    if (!selectedCompetition) return;

    setErrors({});
    setCopiedRefCode(false);
    setSubmitted({
      referenceCode: generateReferenceCode(),
      categoryLabel:
        selectedCategoryOption?.label ?? selectedCompetition.category,
      competition: selectedCompetition,
      students: students.map((student) => ({
        ...student,
        fullName: student.fullName.trim(),
        institute: student.institute.trim(),
        otherProgramme: student.otherProgramme.trim(),
        branch: student.branch.trim(),
      })),
      paymentFileName: paymentFile?.name ?? null,
      paymentFileSize: paymentFile?.size ?? null,
    });
    requestAnimationFrame(scrollPageToTop);
  };

  const handleEditDetails = () => {
    setSubmitted(null);
    setCopiedRefCode(false);
    requestAnimationFrame(scrollPageToTop);
  };

  const handleResetForm = () => {
    setEventCategory("");
    setCompetitionId("");
    setStudents([createEmptyStudent("student-1")]);
    replacePaymentFile(null);
    setErrors({});
    setSubmitted(null);
    setCopiedRefCode(false);
    requestAnimationFrame(scrollPageToTop);
  };

  const handleCopyRefCode = async () => {
    if (!submitted) return;
    try {
      await navigator.clipboard?.writeText(submitted.referenceCode);
      setCopiedRefCode(true);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedRefCode(false);
        copyTimerRef.current = 0;
      }, 2200);
    } catch {
      setCopiedRefCode(false);
    }
  };

  const activePortraitPosClass = activeDossierCompetition
    ? PORTRAIT_POSITION_CLASS[activeDossierCompetition.id] ?? ""
    : "";
  const isActiveEsports = activeDossierCompetition?.id === "esports";

  const step1Label = submitted
    ? "RECORDED"
    : step1Complete
      ? "READY"
      : "PENDING";
  const step2Label = submitted
    ? "RECORDED"
    : `${completedStudentsCount}/${students.length}`;
  const step3Label = submitted
    ? "RECORDED"
    : isFreeCompetition
      ? "FREE"
      : paymentFile
        ? "ATTACHED"
        : "PENDING";

  return (
    <div ref={pageRef} className={styles.page}>
      {/* Full-Width Warm-Paper Top Header Bar */}
      <header className={styles.topHeader}>
        <div className={styles.topHeaderInner}>
          <button
            type="button"
            className={styles.brandBtn}
            onClick={handleBackToFestival}
            aria-label={`Back to ${site.college} ${site.festName} home`}
          >
            <svg
              className={styles.brandCrest}
              aria-hidden="true"
              viewBox="0 0 48 48"
              width="34"
              height="34"
            >
              <use href="#crest" />
            </svg>
            <span className={styles.brandName}>{site.festName}</span>
          </button>

          <div className={styles.topHeaderRight}>
            <span className={styles.topHeaderTag}>
              12 &amp; 13 FEB 2027 &middot; {site.college}
            </span>
            <button
              type="button"
              className={styles.backBtn}
              onClick={handleBackToFestival}
            >
              <span className={styles.backBtnArrow} aria-hidden="true">
                &larr;
              </span>
              <span>BACK TO FESTIVAL</span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Bleed Dark Editorial Masthead Hero Banner */}
      <div
        className={styles.hero}
        role="region"
        aria-labelledby="registration-page-title"
      >
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <div className={styles.heroEyebrow}>
              <span className={styles.heroEyebrowBar} aria-hidden="true" />
              <span>
                {submitted
                  ? `${site.college} ${site.festName} · ${site.edition} OFFICIAL ENTRY PASS`
                  : `${site.college} ${site.festName} · ${site.edition} OFFICIAL REGISTRATION`}
              </span>
            </div>

            <h1 id="registration-page-title" className={styles.heroTitle}>
              <span className={styles.heroWord}>REGISTER</span>{" "}
              <span className={styles.heroWord}>YOUR</span>{" "}
              <span className={styles.heroAccentWord}>SQUAD</span>
            </h1>

            <p className={styles.heroSubcopy}>
              Select your event and competition below. Team slots adjust
              automatically for 2 to 4 students.
            </p>
          </div>

          <div className={styles.heroDossierStrip} aria-label="Festival facts">
            <div className={styles.heroFactRow}>
              <span className={styles.heroFactKey}>DATES</span>
              <span className={styles.heroFactVal}>12 &amp; 13 FEB 2027</span>
            </div>
            <div className={styles.heroFactRow}>
              <span className={styles.heroFactKey}>EVENTS</span>
              <span className={styles.heroFactVal}>
                {competitionCount} COMPETITIONS
              </span>
            </div>
            <div className={styles.heroFactRow}>
              <span className={styles.heroFactKey}>MODE</span>
              <span className={styles.heroFactVal}>FRONTEND PREVIEW</span>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Page Warm-Paper Main Workspace */}
      <main className={styles.workspace} id="registration-workspace">
        <div className={styles.workspaceInner}>
          {/* Tablet & Mobile Sticky 3-Step Entry Progress Summary (< 1024px) */}
          <div
            className={styles.mobileProgressBar}
            aria-label="Registration progress"
          >
            <ol className={styles.mobileLedgerList}>
              <li
                className={`${styles.mobileLedgerItem}${step1Complete ? ` ${styles.mobileLedgerItemDone}` : ""}`}
              >
                <span
                  className={`${styles.ledgerSquare}${step1Complete ? ` ${styles.ledgerSquareDone}` : ""}`}
                  aria-hidden="true"
                >
                  {step1Complete ? "✓" : ""}
                </span>
                <span className={styles.mobileLedgerText}>
                  <span className={styles.mobileLedgerTitle}>01 Event</span>
                  <span
                    className={`${styles.mobileLedgerState}${step1Complete ? ` ${styles.mobileLedgerStateDone}` : ""}`}
                  >
                    {step1Label}
                  </span>
                </span>
              </li>

              <li
                className={`${styles.mobileLedgerItem}${step2Complete ? ` ${styles.mobileLedgerItemDone}` : ""}`}
              >
                <span
                  className={`${styles.ledgerSquare}${step2Complete ? ` ${styles.ledgerSquareDone}` : ""}`}
                  aria-hidden="true"
                >
                  {step2Complete ? "✓" : ""}
                </span>
                <span className={styles.mobileLedgerText}>
                  <span className={styles.mobileLedgerTitle}>02 Students</span>
                  <span
                    className={`${styles.mobileLedgerState}${step2Complete ? ` ${styles.mobileLedgerStateDone}` : ""}`}
                  >
                    {step2Label}
                  </span>
                </span>
              </li>

              <li
                className={`${styles.mobileLedgerItem}${step3Complete ? ` ${styles.mobileLedgerItemDone}` : ""}`}
              >
                <span
                  className={`${styles.ledgerSquare}${step3Complete ? ` ${styles.ledgerSquareDone}` : ""}`}
                  aria-hidden="true"
                >
                  {step3Complete ? "✓" : ""}
                </span>
                <span className={styles.mobileLedgerText}>
                  <span className={styles.mobileLedgerTitle}>03 Payment</span>
                  <span
                    className={`${styles.mobileLedgerState}${step3Complete ? ` ${styles.mobileLedgerStateDone}` : ""}`}
                  >
                    {step3Label}
                  </span>
                </span>
              </li>
            </ol>
          </div>

          <div className={styles.spreadGrid}>
            {/* Left Main Column (~68% width) */}
            <div className={styles.mainColumn}>
              {submitted ? (
                <div className={styles.confirmationWrap}>
                  {/* Editorial Tear-Off Entry Pass Stub */}
                  <div className={styles.ticketStub}>
                    <div className={styles.stubBanner}>
                      <span>ENTRY RECORDED &middot; FRONTEND PREVIEW</span>
                      <span>
                        {site.college} {site.festName} {site.edition}
                      </span>
                    </div>

                    <div className={styles.stubHero}>
                      <div className={styles.stubCodeBlock}>
                        <span className={styles.stubCodeLabel}>
                          REFERENCE CODE
                        </span>
                        <span className={styles.stubCodeValue}>
                          {submitted.referenceCode}
                        </span>
                      </div>
                      <button
                        type="button"
                        className={`${styles.copyCodeBtn}${copiedRefCode ? ` ${styles.copyCodeBtnCopied}` : ""}`}
                        onClick={handleCopyRefCode}
                      >
                        {copiedRefCode ? "COPIED" : "COPY"}
                      </button>
                    </div>

                    <div className={styles.stubTear} aria-hidden="true" />

                    <div className={styles.stubSection}>
                      <span className={styles.stubSectionLabel}>
                        01 / COMPETITION SUMMARY
                      </span>
                      <div className={styles.stubMetaGrid}>
                        <div className={styles.stubMetaCell}>
                          <span className={styles.stubMetaKey}>
                            EVENT CATEGORY
                          </span>
                          <span className={styles.stubMetaVal}>
                            {submitted.categoryLabel}
                          </span>
                          <span className={styles.stubMetaSub}>
                            {submitted.competition.eligibility}
                          </span>
                        </div>
                        <div className={styles.stubMetaCell}>
                          <span className={styles.stubMetaKey}>
                            COMPETITION
                          </span>
                          <span className={styles.stubMetaVal}>
                            {submitted.competition.name}
                          </span>
                          <span className={styles.stubMetaSub}>
                            {submitted.competition.branch}
                          </span>
                        </div>
                        <div className={styles.stubMetaCell}>
                          <span className={styles.stubMetaKey}>
                            TEAM ROSTER
                          </span>
                          <span className={styles.stubMetaVal}>
                            {submitted.students.length}{" "}
                            {submitted.students.length === 1
                              ? "Student"
                              : "Students"}
                          </span>
                          <span className={styles.stubMetaSub}>
                            {submitted.competition.team}
                          </span>
                        </div>
                        <div className={styles.stubMetaCell}>
                          <span className={styles.stubMetaKey}>
                            {submitted.competition.duration
                              ? "DURATION"
                              : "ENTRY FEE"}
                          </span>
                          <span className={styles.stubMetaVal}>
                            {submitted.competition.isFree
                              ? "Free Entry"
                              : submitted.competition.duration ??
                                submitted.competition.fee ??
                                "TBA"}
                          </span>
                          <span className={styles.stubMetaSub}>
                            {site.datesLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className={styles.stubTear} aria-hidden="true" />

                    <div className={styles.stubSection}>
                      <span className={styles.stubSectionLabel}>
                        02 / TEAM ROSTER ({submitted.students.length}{" "}
                        {submitted.students.length === 1
                          ? "STUDENT"
                          : "STUDENTS"}
                        )
                      </span>
                      <div className={styles.stubRoster}>
                        {submitted.students.map((student, index) => {
                          const programmeDisplay =
                            student.programme === "Others"
                              ? `Others (${student.otherProgramme})`
                              : student.programme;

                          return (
                            <div
                              key={student.uid}
                              className={styles.stubRosterRow}
                            >
                              <div className={styles.stubRosterTop}>
                                <div className={styles.stubRosterIdentity}>
                                  <span className={styles.studentNumBox}>
                                    {formatTwoDigits(index + 1)}
                                  </span>
                                  <span className={styles.stubRosterName}>
                                    {student.fullName}
                                  </span>
                                </div>
                                {submitted.students.length > 1 &&
                                  index === 0 && (
                                    <span className={styles.teamLeadStamp}>
                                      TEAM LEAD
                                    </span>
                                  )}
                              </div>

                              <div className={styles.stubRosterGrid}>
                                <div className={styles.stubDetailItem}>
                                  <span className={styles.stubDetailKey}>
                                    INSTITUTE
                                  </span>
                                  <span className={styles.stubDetailVal}>
                                    {student.institute}
                                  </span>
                                </div>
                                <div className={styles.stubDetailItem}>
                                  <span className={styles.stubDetailKey}>
                                    YEAR &amp; PROGRAMME
                                  </span>
                                  <span className={styles.stubDetailVal}>
                                    {student.year} &middot; {programmeDisplay}
                                  </span>
                                </div>
                                <div className={styles.stubDetailItem}>
                                  <span className={styles.stubDetailKey}>
                                    BRANCH
                                  </span>
                                  <span className={styles.stubDetailVal}>
                                    {student.branch}
                                  </span>
                                </div>
                                <div className={styles.stubDetailItem}>
                                  <span className={styles.stubDetailKey}>
                                    WHATSAPP MOBILE
                                  </span>
                                  <span className={styles.stubDetailVal}>
                                    +91 {student.mobile}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className={styles.stubTear} aria-hidden="true" />

                    <div className={styles.stubSection}>
                      <span className={styles.stubSectionLabel}>
                        03 / PAYMENT ATTACHMENT
                      </span>
                      {submitted.paymentFileName ? (
                        <div className={styles.receiptCard}>
                          <div className={styles.receiptThumbWrap}>
                            {paymentPreviewUrl && !previewLoadError ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={paymentPreviewUrl}
                                alt="Uploaded payment screenshot preview"
                                className={styles.receiptThumb}
                                onError={() => setPreviewLoadError(true)}
                              />
                            ) : (
                              <span className={styles.receiptFallback}>
                                IMAGE FILE
                              </span>
                            )}
                          </div>
                          <div className={styles.receiptMeta}>
                            <span
                              className={styles.receiptFileName}
                              title={submitted.paymentFileName}
                            >
                              {submitted.paymentFileName}
                            </span>
                            <span className={styles.receiptFileMeta}>
                              <span className={styles.receiptAttachedTag}>
                                ATTACHED
                              </span>
                              {submitted.paymentFileSize !== null && (
                                <span>
                                  {formatFileSize(submitted.paymentFileSize)}
                                </span>
                              )}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className={styles.freeNoticeStrip}>
                          <span className={styles.freeNoticeLabel}>
                            FREE ENTRY
                          </span>
                          No payment screenshot required for{" "}
                          {submitted.competition.name}.
                        </div>
                      )}
                    </div>

                    <div className={styles.stubNotice} role="status">
                      Frontend validation preview only: all details above passed
                      local checks. Live server submission and payment
                      verification will activate once the backend is connected.
                    </div>
                  </div>

                  {/* Confirmation Actions Bar */}
                  <div className={styles.stubActionsBar}>
                    <div className={styles.stubActionsLeft}>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={handleEditDetails}
                      >
                        EDIT DETAILS
                      </button>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={handleResetForm}
                      >
                        REGISTER ANOTHER TEAM
                      </button>
                    </div>
                    <button
                      type="button"
                      className={styles.primaryCta}
                      onClick={handleBackToFestival}
                    >
                      RETURN TO FESTIVAL
                      <span
                        className={styles.primaryCtaArrow}
                        aria-hidden="true"
                      >
                        &rarr;
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  className={styles.form}
                  onSubmit={handleSubmit}
                  noValidate
                >
                  {/* Section 01: Event & Competition */}
                  <div
                    className={styles.formSection}
                    role="region"
                    aria-labelledby="reg-sec-event"
                  >
                    <div className={styles.sectionHeader}>
                      <div className={styles.sectionHeaderLeft}>
                        <span className={styles.sectionNum} aria-hidden="true">
                          01
                        </span>
                        <h2 id="reg-sec-event" className={styles.sectionTitle}>
                          EVENT &amp; COMPETITION
                        </h2>
                      </div>
                      {selectedCompetition && (
                        <span className={styles.sectionPill}>
                          {selectedCompetition.category}
                        </span>
                      )}
                    </div>

                    <div className={styles.selectGrid}>
                      <div className={styles.field}>
                        <label
                          htmlFor="reg-event-category"
                          className={styles.fieldLabel}
                        >
                          <span>
                            Event Participating in
                            <span
                              className={styles.requiredMark}
                              aria-hidden="true"
                            >
                              *
                            </span>
                          </span>
                        </label>
                        <select
                          id="reg-event-category"
                          className={`${styles.select}${!eventCategory ? ` ${styles.selectPlaceholder}` : ""}${errors.eventCategory ? ` ${styles.inputInvalid}` : ""}`}
                          value={eventCategory}
                          required
                          aria-invalid={Boolean(errors.eventCategory)}
                          aria-describedby={
                            errors.eventCategory
                              ? "reg-event-category-error"
                              : selectedCategoryOption
                                ? "reg-event-category-hint"
                                : undefined
                          }
                          onChange={(event) =>
                            handleCategoryChange(
                              event.target.value as EventCategory | "",
                            )
                          }
                        >
                          <option value="">Select event category</option>
                          {eventCategoryOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        {errors.eventCategory ? (
                          <span
                            id="reg-event-category-error"
                            className={styles.fieldError}
                            role="alert"
                          >
                            {errors.eventCategory}
                          </span>
                        ) : selectedCategoryOption ? (
                          <span
                            id="reg-event-category-hint"
                            className={styles.fieldHint}
                          >
                            {selectedCategoryOption.note}
                          </span>
                        ) : null}
                      </div>

                      <div className={styles.field}>
                        <label
                          htmlFor="reg-competition"
                          className={styles.fieldLabel}
                        >
                          <span>
                            Competition participating in
                            <span
                              className={styles.requiredMark}
                              aria-hidden="true"
                            >
                              *
                            </span>
                          </span>
                        </label>
                        <select
                          id="reg-competition"
                          className={`${styles.select}${!competitionId ? ` ${styles.selectPlaceholder}` : ""}${errors.competitionId ? ` ${styles.inputInvalid}` : ""}`}
                          value={competitionId}
                          disabled={!eventCategory}
                          required
                          aria-invalid={Boolean(errors.competitionId)}
                          aria-describedby={
                            errors.competitionId
                              ? "reg-competition-error"
                              : undefined
                          }
                          onChange={(event) =>
                            handleCompetitionChange(event.target.value)
                          }
                        >
                          <option value="">
                            {eventCategory
                              ? "Select competition"
                              : "Select an event category first"}
                          </option>
                          {availableCompetitions.map((comp) => (
                            <option key={comp.id} value={comp.id}>
                              {comp.name} ({comp.branch})
                            </option>
                          ))}
                        </select>
                        {errors.competitionId && (
                          <span
                            id="reg-competition-error"
                            className={styles.fieldError}
                            role="alert"
                          >
                            {errors.competitionId}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Tablet/Mobile Compact Competition Dossier Strip (< 1024px) */}
                    {selectedCompetition && (
                      <div className={styles.mobileCompStrip} aria-live="polite">
                        <div
                          className={`${styles.mobileCompPortrait}${selectedCompetition.id === "esports" ? ` ${styles.mobileCompPortraitEsports}` : ""}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/${selectedCompetition.portrait}`}
                            alt={`${selectedCompetition.name} artwork`}
                            className={
                              PORTRAIT_POSITION_CLASS[selectedCompetition.id] ??
                              ""
                            }
                          />
                        </div>
                        <div className={styles.mobileCompInfo}>
                          <div className={styles.mobileCompHead}>
                            <span className={styles.mobileCompName}>
                              {selectedCompetition.name}
                            </span>
                            {selectedCompetition.isFree && (
                              <span className={styles.sectionTag}>
                                FREE ENTRY
                              </span>
                            )}
                          </div>
                          <div className={styles.mobileCompSpecs}>
                            <span>{selectedCompetition.team}</span>
                            <span>
                              {selectedCompetition.duration ??
                                selectedCompetition.fee ??
                                "TBA"}
                            </span>
                            <span>{selectedCompetition.eligibility}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Section 02: Student Details */}
                  <div
                    className={styles.formSection}
                    role="region"
                    aria-labelledby="reg-sec-students"
                  >
                    <div className={styles.sectionHeader}>
                      <div className={styles.sectionHeaderLeft}>
                        <span className={styles.sectionNum} aria-hidden="true">
                          02
                        </span>
                        <h2
                          id="reg-sec-students"
                          className={styles.sectionTitle}
                        >
                          STUDENT DETAILS
                        </h2>
                      </div>
                      <span className={styles.sectionPill}>
                        {students.length}{" "}
                        {students.length === 1 ? "STUDENT" : "STUDENTS"}
                      </span>
                    </div>

                    {/* Variable Team Size Selector Bar */}
                    {selectedCompetition && hasVariableTeamSize && (
                      <div className={styles.teamBar}>
                        <div className={styles.teamBarMeta}>
                          <span className={styles.teamBarTitle}>
                            NUMBER OF STUDENTS
                          </span>
                          <span className={styles.teamBarSub}>
                            Choose between {selectedCompetition.minTeam} and{" "}
                            {selectedCompetition.maxTeam} students for{" "}
                            {selectedCompetition.name}.
                          </span>
                        </div>
                        <div
                          className={styles.sizeSelectorGroup}
                          role="group"
                          aria-label="Number of Students"
                        >
                          {teamSizeOptions.map((count) => (
                            <button
                              key={count}
                              type="button"
                              className={styles.sizeBtn}
                              aria-pressed={students.length === count}
                              onClick={() => handleSetTeamSize(count)}
                            >
                              {count}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Fixed Team Composition Stamp */}
                    {selectedCompetition && hasFixedTeamSize && (
                      <div className={styles.teamBar}>
                        <div className={styles.teamBarMeta}>
                          <span className={styles.teamBarTitle}>
                            TEAM COMPOSITION
                          </span>
                          <span className={styles.teamBarSub}>
                            All {selectedCompetition.minTeam} student entries
                            are required for {selectedCompetition.name}.
                          </span>
                        </div>
                        <span className={styles.fixedStamp}>
                          {getFixedTeamStampLabel(selectedCompetition)}
                        </span>
                      </div>
                    )}

                    {/* Stacked Student Entry Sheets (Student 1, 2, 3, 4) */}
                    <div className={styles.studentList}>
                      {students.map((student, index) => {
                        const uid = student.uid;
                        const canRemove = Boolean(
                          selectedCompetition &&
                            hasVariableTeamSize &&
                            index >= selectedCompetition.minTeam,
                        );
                        const sameAsLeadInstitute =
                          index > 0 &&
                          leadInstitute.length > 0 &&
                          student.institute.trim() === leadInstitute;

                        const fullNameErr = errors[`${uid}:fullName`];
                        const instituteErr = errors[`${uid}:institute`];
                        const yearErr = errors[`${uid}:year`];
                        const programmeErr = errors[`${uid}:programme`];
                        const otherProgrammeErr =
                          errors[`${uid}:otherProgramme`];
                        const branchErr = errors[`${uid}:branch`];
                        const mobileErr = errors[`${uid}:mobile`];
                        const yearLabelId = `reg-student-${index}-year-label`;

                        return (
                          <div key={uid} className={styles.studentSheet}>
                            <div className={styles.studentHeader}>
                              <div className={styles.studentHeaderLeft}>
                                <span className={styles.studentNumBox}>
                                  {formatTwoDigits(index + 1)}
                                </span>
                                <h3 className={styles.studentLabelTitle}>
                                  STUDENT {index + 1}
                                </h3>
                                {students.length > 1 && index === 0 && (
                                  <span className={styles.teamLeadStamp}>
                                    TEAM LEAD
                                  </span>
                                )}
                              </div>

                              <div className={styles.studentHeaderActions}>
                                {index > 0 && leadInstitute.length > 0 && (
                                  <button
                                    type="button"
                                    className={`${styles.sameInstituteBtn}${sameAsLeadInstitute ? ` ${styles.sameInstituteBtnActive}` : ""}`}
                                    onClick={() =>
                                      handleCopyInstituteFromLead(index)
                                    }
                                  >
                                    {sameAsLeadInstitute
                                      ? "Institute matched"
                                      : "Same institute as Student 1"}
                                  </button>
                                )}
                                {canRemove && (
                                  <button
                                    type="button"
                                    className={styles.removeStudentBtn}
                                    aria-label={`Remove Student ${index + 1}`}
                                    onClick={() => handleRemoveStudent(index)}
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className={styles.studentBody}>
                              <div className={styles.fieldGrid}>
                                {/* 1. Full Name */}
                                <div
                                  className={`${styles.field} ${styles.fieldFull}`}
                                >
                                  <label
                                    htmlFor={`reg-student-${index}-fullName`}
                                    className={styles.fieldLabel}
                                  >
                                    <span>
                                      Full Name of the student (As required on
                                      the certificate)
                                      <span
                                        className={styles.requiredMark}
                                        aria-hidden="true"
                                      >
                                        *
                                      </span>
                                    </span>
                                  </label>
                                  <input
                                    id={`reg-student-${index}-fullName`}
                                    type="text"
                                    className={`${styles.input}${fullNameErr ? ` ${styles.inputInvalid}` : ""}`}
                                    placeholder="e.g. Aarav Rajesh Sharma"
                                    autoComplete={index === 0 ? "name" : "off"}
                                    required
                                    value={student.fullName}
                                    aria-invalid={Boolean(fullNameErr)}
                                    aria-describedby={
                                      fullNameErr
                                        ? `reg-student-${index}-fullName-error`
                                        : undefined
                                    }
                                    onChange={(event) =>
                                      updateStudentField(
                                        index,
                                        "fullName",
                                        event.target.value,
                                      )
                                    }
                                  />
                                  {fullNameErr && (
                                    <span
                                      id={`reg-student-${index}-fullName-error`}
                                      className={styles.fieldError}
                                      role="alert"
                                    >
                                      {fullNameErr}
                                    </span>
                                  )}
                                </div>

                                {/* 2. Name of the institute */}
                                <div
                                  className={`${styles.field} ${styles.fieldFull}`}
                                >
                                  <label
                                    htmlFor={`reg-student-${index}-institute`}
                                    className={styles.fieldLabel}
                                  >
                                    <span>
                                      Name of the institute
                                      <span
                                        className={styles.requiredMark}
                                        aria-hidden="true"
                                      >
                                        *
                                      </span>
                                    </span>
                                  </label>
                                  <input
                                    id={`reg-student-${index}-institute`}
                                    type="text"
                                    className={`${styles.input}${instituteErr ? ` ${styles.inputInvalid}` : ""}`}
                                    placeholder="e.g. MLCOE, Pune"
                                    autoComplete={
                                      index === 0 ? "organization" : "off"
                                    }
                                    required
                                    value={student.institute}
                                    aria-invalid={Boolean(instituteErr)}
                                    aria-describedby={
                                      instituteErr
                                        ? `reg-student-${index}-institute-error`
                                        : undefined
                                    }
                                    onChange={(event) =>
                                      updateStudentField(
                                        index,
                                        "institute",
                                        event.target.value,
                                      )
                                    }
                                  />
                                  {instituteErr && (
                                    <span
                                      id={`reg-student-${index}-institute-error`}
                                      className={styles.fieldError}
                                      role="alert"
                                    >
                                      {instituteErr}
                                    </span>
                                  )}
                                </div>

                                {/* 3. Year (4-cell segmented radiogroup) */}
                                <div className={styles.field}>
                                  <span
                                    id={yearLabelId}
                                    className={styles.fieldLabel}
                                  >
                                    <span>
                                      Year
                                      <span
                                        className={styles.requiredMark}
                                        aria-hidden="true"
                                      >
                                        *
                                      </span>
                                    </span>
                                  </span>
                                  <div
                                    role="radiogroup"
                                    aria-labelledby={yearLabelId}
                                    aria-invalid={Boolean(yearErr)}
                                    aria-describedby={
                                      yearErr
                                        ? `reg-student-${index}-year-error`
                                        : undefined
                                    }
                                    className={`${styles.yearGroup}${yearErr ? ` ${styles.yearGroupInvalid}` : ""}`}
                                  >
                                    {yearOptions.map((yearOption, optIdx) => {
                                      const isChecked =
                                        student.year === yearOption;
                                      const isTabTarget =
                                        isChecked ||
                                        (!student.year && optIdx === 0);

                                      return (
                                        <button
                                          key={yearOption}
                                          id={
                                            optIdx === 0
                                              ? `reg-student-${index}-year`
                                              : undefined
                                          }
                                          type="button"
                                          role="radio"
                                          aria-checked={isChecked}
                                          tabIndex={isTabTarget ? 0 : -1}
                                          className={styles.yearCell}
                                          onClick={() =>
                                            updateStudentField(
                                              index,
                                              "year",
                                              yearOption,
                                            )
                                          }
                                          onKeyDown={(event) =>
                                            handleYearKeyDown(
                                              event,
                                              index,
                                              optIdx,
                                            )
                                          }
                                        >
                                          {yearOption}
                                        </button>
                                      );
                                    })}
                                  </div>
                                  {yearErr && (
                                    <span
                                      id={`reg-student-${index}-year-error`}
                                      className={styles.fieldError}
                                      role="alert"
                                    >
                                      {yearErr}
                                    </span>
                                  )}
                                </div>

                                {/* 4. Programme */}
                                <div className={styles.field}>
                                  <label
                                    htmlFor={`reg-student-${index}-programme`}
                                    className={styles.fieldLabel}
                                  >
                                    <span>
                                      Programme
                                      <span
                                        className={styles.requiredMark}
                                        aria-hidden="true"
                                      >
                                        *
                                      </span>
                                    </span>
                                  </label>
                                  <select
                                    id={`reg-student-${index}-programme`}
                                    className={`${styles.select}${!student.programme ? ` ${styles.selectPlaceholder}` : ""}${programmeErr ? ` ${styles.inputInvalid}` : ""}`}
                                    required
                                    value={student.programme}
                                    aria-invalid={Boolean(programmeErr)}
                                    aria-describedby={
                                      programmeErr
                                        ? `reg-student-${index}-programme-error`
                                        : undefined
                                    }
                                    onChange={(event) =>
                                      updateStudentField(
                                        index,
                                        "programme",
                                        event.target.value as
                                          | StudentProgramme
                                          | "",
                                      )
                                    }
                                  >
                                    <option value="">Select programme</option>
                                    {programmeOptions.map((progOption) => (
                                      <option
                                        key={progOption}
                                        value={progOption}
                                      >
                                        {progOption}
                                      </option>
                                    ))}
                                  </select>
                                  {programmeErr && (
                                    <span
                                      id={`reg-student-${index}-programme-error`}
                                      className={styles.fieldError}
                                      role="alert"
                                    >
                                      {programmeErr}
                                    </span>
                                  )}
                                </div>

                                {/* Conditional Specify Programme */}
                                {student.programme === "Others" && (
                                  <div
                                    className={`${styles.field} ${styles.fieldFull}`}
                                  >
                                    <label
                                      htmlFor={`reg-student-${index}-otherProgramme`}
                                      className={styles.fieldLabel}
                                    >
                                      <span>
                                        Specify Programme
                                        <span
                                          className={styles.requiredMark}
                                          aria-hidden="true"
                                        >
                                          *
                                        </span>
                                      </span>
                                    </label>
                                    <input
                                      id={`reg-student-${index}-otherProgramme`}
                                      type="text"
                                      className={`${styles.input}${otherProgrammeErr ? ` ${styles.inputInvalid}` : ""}`}
                                      placeholder="Enter your programme"
                                      required
                                      value={student.otherProgramme}
                                      aria-invalid={Boolean(otherProgrammeErr)}
                                      aria-describedby={
                                        otherProgrammeErr
                                          ? `reg-student-${index}-otherProgramme-error`
                                          : undefined
                                      }
                                      onChange={(event) =>
                                        updateStudentField(
                                          index,
                                          "otherProgramme",
                                          event.target.value,
                                        )
                                      }
                                    />
                                    {otherProgrammeErr && (
                                      <span
                                        id={`reg-student-${index}-otherProgramme-error`}
                                        className={styles.fieldError}
                                        role="alert"
                                      >
                                        {otherProgrammeErr}
                                      </span>
                                    )}
                                  </div>
                                )}

                                {/* 5. Branch */}
                                <div className={styles.field}>
                                  <label
                                    htmlFor={`reg-student-${index}-branch`}
                                    className={styles.fieldLabel}
                                  >
                                    <span>
                                      Branch
                                      <span
                                        className={styles.requiredMark}
                                        aria-hidden="true"
                                      >
                                        *
                                      </span>
                                    </span>
                                  </label>
                                  <input
                                    id={`reg-student-${index}-branch`}
                                    type="text"
                                    className={`${styles.input}${branchErr ? ` ${styles.inputInvalid}` : ""}`}
                                    placeholder="e.g. Computer Engineering, AI & ML, IT, ENTC"
                                    required
                                    value={student.branch}
                                    aria-invalid={Boolean(branchErr)}
                                    aria-describedby={
                                      branchErr
                                        ? `reg-student-${index}-branch-error`
                                        : undefined
                                    }
                                    onChange={(event) =>
                                      updateStudentField(
                                        index,
                                        "branch",
                                        event.target.value,
                                      )
                                    }
                                  />
                                  {branchErr && (
                                    <span
                                      id={`reg-student-${index}-branch-error`}
                                      className={styles.fieldError}
                                      role="alert"
                                    >
                                      {branchErr}
                                    </span>
                                  )}
                                </div>

                                {/* 6. 10 Digit Mobile Number (WhatsApp) */}
                                <div className={styles.field}>
                                  <label
                                    htmlFor={`reg-student-${index}-mobile`}
                                    className={styles.fieldLabel}
                                  >
                                    <span>
                                      10 Digit Mobile Number (WhatsApp)
                                      <span
                                        className={styles.requiredMark}
                                        aria-hidden="true"
                                      >
                                        *
                                      </span>
                                    </span>
                                  </label>
                                  <div
                                    className={`${styles.phoneWrap}${mobileErr ? ` ${styles.phoneWrapInvalid}` : ""}`}
                                  >
                                    <span
                                      className={styles.phonePrefix}
                                      aria-hidden="true"
                                    >
                                      +91
                                    </span>
                                    <input
                                      id={`reg-student-${index}-mobile`}
                                      type="tel"
                                      inputMode="numeric"
                                      maxLength={10}
                                      className={styles.phoneInput}
                                      placeholder="9876543210"
                                      autoComplete={
                                        index === 0 ? "tel-national" : "off"
                                      }
                                      required
                                      value={student.mobile}
                                      aria-invalid={Boolean(mobileErr)}
                                      aria-describedby={
                                        mobileErr
                                          ? `reg-student-${index}-mobile-error`
                                          : undefined
                                      }
                                      onChange={(event) => {
                                        const digitsOnly = event.target.value
                                          .replace(/\D/g, "")
                                          .slice(0, 10);
                                        updateStudentField(
                                          index,
                                          "mobile",
                                          digitsOnly,
                                        );
                                      }}
                                    />
                                    <span
                                      className={`${styles.phoneCount}${MOBILE_REGEX.test(student.mobile) ? ` ${styles.phoneCountValid}` : ""}`}
                                      aria-hidden="true"
                                    >
                                      {student.mobile.length}/10
                                    </span>
                                  </div>
                                  {mobileErr && (
                                    <span
                                      id={`reg-student-${index}-mobile-error`}
                                      className={styles.fieldError}
                                      role="alert"
                                    >
                                      {mobileErr}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Full-Width Add Student Bar */}
                    {selectedCompetition &&
                      hasVariableTeamSize &&
                      students.length < selectedCompetition.maxTeam && (
                        <button
                          type="button"
                          className={styles.addStudentBtn}
                          onClick={handleAddStudent}
                        >
                          + ADD STUDENT {students.length + 1}
                        </button>
                      )}
                  </div>

                  {/* Section 03: Payment Proof */}
                  <div
                    className={styles.formSection}
                    role="region"
                    aria-labelledby="reg-sec-payment"
                  >
                    <div className={styles.sectionHeader}>
                      <div className={styles.sectionHeaderLeft}>
                        <span className={styles.sectionNum} aria-hidden="true">
                          03
                        </span>
                        <h2
                          id="reg-sec-payment"
                          className={styles.sectionTitle}
                        >
                          PAYMENT PROOF
                        </h2>
                      </div>
                      {isFreeCompetition && (
                        <span className={styles.sectionTag}>
                          FREE ENTRY &middot; OPTIONAL
                        </span>
                      )}
                    </div>

                    {isFreeCompetition && (
                      <div className={styles.freeNoticeStrip}>
                        <span className={styles.freeNoticeLabel}>
                          FREE ENTRY
                        </span>
                        Payment screenshot is optional for EggVerse. First-year
                        MLCOE students can submit without attaching a receipt.
                      </div>
                    )}

                    <div className={styles.field}>
                      <div className={styles.fieldLabel}>
                        <span>
                          Screenshot of Payment (Attachment)
                          {!isFreeCompetition && (
                            <span
                              className={styles.requiredMark}
                              aria-hidden="true"
                            >
                              *
                            </span>
                          )}
                        </span>
                        {isFreeCompetition && (
                          <span className={styles.optionalTag}>OPTIONAL</span>
                        )}
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        tabIndex={-1}
                        className={styles.hiddenFileInput}
                        accept="image/png,image/jpeg,image/webp,image/heic,.png,.jpg,.jpeg,.webp,.heic,.heif"
                        aria-label="Screenshot of Payment Attachment"
                        aria-invalid={Boolean(errors.paymentProof)}
                        aria-describedby={
                          errors.paymentProof
                            ? "reg-payment-proof-error"
                            : undefined
                        }
                        onChange={handleFileInputChange}
                      />

                      {paymentFile ? (
                        <div
                          id="reg-payment-proof"
                          tabIndex={-1}
                          className={styles.receiptCard}
                        >
                          <div className={styles.receiptThumbWrap}>
                            {paymentPreviewUrl && !previewLoadError ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={paymentPreviewUrl}
                                alt="Selected payment screenshot preview"
                                className={styles.receiptThumb}
                                onError={() => setPreviewLoadError(true)}
                              />
                            ) : (
                              <span className={styles.receiptFallback}>
                                IMAGE FILE
                              </span>
                            )}
                          </div>

                          <div className={styles.receiptMeta}>
                            <span
                              className={styles.receiptFileName}
                              title={paymentFile.name}
                            >
                              {paymentFile.name}
                            </span>
                            <span className={styles.receiptFileMeta}>
                              <span className={styles.receiptAttachedTag}>
                                ATTACHED
                              </span>
                              <span>{formatFileSize(paymentFile.size)}</span>
                            </span>
                          </div>

                          <div className={styles.receiptActions}>
                            <button
                              type="button"
                              className={styles.receiptActionBtn}
                              onClick={() => fileInputRef.current?.click()}
                            >
                              REPLACE
                            </button>
                            <button
                              type="button"
                              className={`${styles.receiptActionBtn} ${styles.receiptActionDanger}`}
                              onClick={() => replacePaymentFile(null)}
                            >
                              REMOVE
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`${styles.dropzone}${isDraggingFile ? ` ${styles.dropzoneActive}` : ""}${errors.paymentProof ? ` ${styles.dropzoneInvalid}` : ""}`}
                          onDragOver={handleDropZoneDragOver}
                          onDragLeave={handleDropZoneDragLeave}
                          onDrop={handleDropZoneDrop}
                          onClick={(event) => {
                            if (
                              (event.target as HTMLElement).closest("button")
                            ) {
                              return;
                            }
                            fileInputRef.current?.click();
                          }}
                        >
                          <div className={styles.dropzoneCopy}>
                            <span className={styles.dropzoneTitle}>
                              Drop payment screenshot here or attach a file
                            </span>
                            <span className={styles.dropzoneHint}>
                              PNG / JPG / WEBP / HEIC &middot; MAX 5 MB
                            </span>
                          </div>
                          <button
                            id="reg-payment-proof"
                            type="button"
                            className={styles.attachBtn}
                            aria-describedby={
                              errors.paymentProof
                                ? "reg-payment-proof-error"
                                : undefined
                            }
                            onClick={() => fileInputRef.current?.click()}
                          >
                            ATTACH SCREENSHOT
                          </button>
                        </div>
                      )}

                      {errors.paymentProof && (
                        <span
                          id="reg-payment-proof-error"
                          className={styles.fieldError}
                          role="alert"
                        >
                          {errors.paymentProof}
                        </span>
                      )}
                    </div>
                  </div>

                  {errorCount > 0 && (
                    <div className={styles.errorSummary} role="alert">
                      REVIEW {errorCount}{" "}
                      {errorCount === 1
                        ? "HIGHLIGHTED FIELD"
                        : "HIGHLIGHTED FIELDS"}{" "}
                      ABOVE BEFORE SUBMITTING YOUR ENTRY.
                    </div>
                  )}

                  {/* Form Footer Action Row */}
                  <div className={styles.formFooter}>
                    <div className={styles.formFooterStatus}>
                      {errorCount > 0 ? (
                        <span className={styles.formFooterStatusError}>
                          {errorCount}{" "}
                          {errorCount === 1 ? "FIELD NEEDS" : "FIELDS NEED"}{" "}
                          ATTENTION
                        </span>
                      ) : selectedCompetition ? (
                        <>
                          <span className={styles.formFooterStatusStrong}>
                            {selectedCompetition.name}
                          </span>{" "}
                          &middot; {students.length}{" "}
                          {students.length === 1 ? "STUDENT" : "STUDENTS"}
                        </>
                      ) : (
                        "SELECT EVENT & COMPETITION TO CONTINUE"
                      )}
                    </div>

                    <div className={styles.formFooterActions}>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={handleResetForm}
                      >
                        RESET FORM
                      </button>
                      <button type="submit" className={styles.primaryCta}>
                        SUBMIT ENTRY
                        <span
                          className={styles.primaryCtaArrow}
                          aria-hidden="true"
                        >
                          &rarr;
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>

            {/* Right Sticky Dossier Column (Desktop >= 1024px) */}
            <aside
              className={styles.dossierAside}
              aria-label="Competition dossier and registration ledger"
            >
              <div className={styles.dossierPanel}>
                <div className={styles.dossierRibbon}>
                  <span>
                    {submitted
                      ? `ENTRY PASS · ${submitted.referenceCode}`
                      : activeDossierCompetition
                        ? `COMPETITION DOSSIER · ${activeDossierCompetition.category}`
                        : `FESTIVAL DOSSIER · ${site.edition}`}
                  </span>
                  {activeDossierCompetition?.isFree && (
                    <span className={styles.dossierRibbonBadge}>FREE</span>
                  )}
                </div>

                <div className={styles.dossierBody}>
                  {/* Live Competition Character Dossier */}
                  <div className={styles.dossierLive} aria-live="polite">
                    {activeDossierCompetition ? (
                      <div
                        key={activeDossierCompetition.id}
                        className={styles.dossierCard}
                      >
                        <div className={styles.dossierPortraitFrame}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/${activeDossierCompetition.portrait}`}
                            alt={`${activeDossierCompetition.name} artwork`}
                            className={`${styles.dossierPortraitImg}${isActiveEsports ? ` ${styles.dossierPortraitEsports}` : activePortraitPosClass ? ` ${activePortraitPosClass}` : ""}`}
                          />
                          <span className={styles.dossierPortraitStamp}>
                            {activeDossierCompetition.category}
                            {activeDossierCompetition.isFree ? " · FREE" : ""}
                          </span>
                        </div>

                        <div className={styles.dossierMetaBox}>
                          <div className={styles.dossierMetaHead}>
                            <span className={styles.dossierBranch}>
                              {activeDossierCompetition.branch}
                            </span>
                            <div className={styles.dossierName}>
                              {activeDossierCompetition.name}
                            </div>
                          </div>
                          <div className={styles.dossierRows}>
                            <div className={styles.dossierRow}>
                              <span className={styles.dossierKey}>
                                TEAM SIZE
                              </span>
                              <span className={styles.dossierVal}>
                                {activeDossierCompetition.team}
                              </span>
                            </div>
                            <div className={styles.dossierRow}>
                              <span className={styles.dossierKey}>
                                {activeDossierCompetition.duration
                                  ? "DURATION"
                                  : "ENTRY FEE"}
                              </span>
                              <span className={styles.dossierVal}>
                                {activeDossierCompetition.duration ??
                                  activeDossierCompetition.fee ??
                                  "TBA"}
                              </span>
                            </div>
                            <div className={styles.dossierRow}>
                              <span className={styles.dossierKey}>
                                ELIGIBILITY
                              </span>
                              <span className={styles.dossierVal}>
                                {activeDossierCompetition.eligibility}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className={styles.defaultDossier}>
                        <div className={styles.dossierRows}>
                          <div className={styles.dossierRow}>
                            <span className={styles.dossierKey}>DATES</span>
                            <span className={styles.dossierVal}>
                              12 &amp; 13 FEB 2027
                            </span>
                          </div>
                          <div className={styles.dossierRow}>
                            <span className={styles.dossierKey}>LINEUP</span>
                            <span className={styles.dossierVal}>
                              {competitionCount} COMPETITIONS
                            </span>
                          </div>
                          <div className={styles.dossierRow}>
                            <span className={styles.dossierKey}>VENUE</span>
                            <span className={styles.dossierVal}>
                              {site.college} CAMPUS
                            </span>
                          </div>
                          <div className={styles.dossierRow}>
                            <span className={styles.dossierKey}>TEAM SIZE</span>
                            <span className={styles.dossierVal}>
                              2 TO 4 STUDENTS
                            </span>
                          </div>
                        </div>
                        <p className={styles.defaultDossierNote}>
                          Select an event category and competition to inspect
                          its character dossier, team size rules, and payment
                          requirement.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* 3-Step Live Entry Ledger */}
                  <div
                    className={styles.dossierLedger}
                    aria-label="Registration progress"
                  >
                    <span className={styles.ledgerHeading}>ENTRY LEDGER</span>
                    <ol className={styles.ledgerList}>
                      <li
                        className={`${styles.ledgerItem}${step1Complete ? ` ${styles.ledgerItemDone}` : ""}`}
                      >
                        <span className={styles.ledgerLeft}>
                          <span
                            className={`${styles.ledgerSquare}${step1Complete ? ` ${styles.ledgerSquareDone}` : ""}`}
                            aria-hidden="true"
                          >
                            {step1Complete ? "✓" : ""}
                          </span>
                          <span className={styles.ledgerLabel}>01 Event</span>
                        </span>
                        <span
                          className={`${styles.ledgerState}${step1Complete ? ` ${styles.ledgerStateDone}` : ""}`}
                        >
                          {step1Label}
                        </span>
                      </li>

                      <li
                        className={`${styles.ledgerItem}${step2Complete ? ` ${styles.ledgerItemDone}` : ""}`}
                      >
                        <span className={styles.ledgerLeft}>
                          <span
                            className={`${styles.ledgerSquare}${step2Complete ? ` ${styles.ledgerSquareDone}` : ""}`}
                            aria-hidden="true"
                          >
                            {step2Complete ? "✓" : ""}
                          </span>
                          <span className={styles.ledgerLabel}>
                            02 Students
                          </span>
                        </span>
                        <span
                          className={`${styles.ledgerState}${step2Complete ? ` ${styles.ledgerStateDone}` : ""}`}
                        >
                          {step2Label}
                        </span>
                      </li>

                      <li
                        className={`${styles.ledgerItem}${step3Complete ? ` ${styles.ledgerItemDone}` : ""}`}
                      >
                        <span className={styles.ledgerLeft}>
                          <span
                            className={`${styles.ledgerSquare}${step3Complete ? ` ${styles.ledgerSquareDone}` : ""}`}
                            aria-hidden="true"
                          >
                            {step3Complete ? "✓" : ""}
                          </span>
                          <span className={styles.ledgerLabel}>03 Payment</span>
                        </span>
                        <span
                          className={`${styles.ledgerState}${step3Complete ? ` ${styles.ledgerStateDone}` : ""}`}
                        >
                          {step3Label}
                        </span>
                      </li>
                    </ol>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Full-Width Dark Ink Page Footer */}
      <footer className={styles.pageFooter}>
        <div className={styles.pageFooterInner}>
          <div className={styles.pageFooterLeft}>
            <svg
              className={styles.pageFooterCrest}
              aria-hidden="true"
              viewBox="0 0 48 48"
              width="28"
              height="28"
            >
              <use href="#crest" />
            </svg>
            <span className={styles.pageFooterCopy}>
              &copy; {site.edition} {site.festName} &middot; {site.college}
            </span>
          </div>

          <button
            type="button"
            className={styles.footerBackBtn}
            onClick={handleBackToFestival}
          >
            <span aria-hidden="true">&larr;</span>
            <span>Back to festival</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
