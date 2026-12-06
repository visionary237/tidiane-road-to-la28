// Types Marine Ford OS · Le voyage (journal de bord public)
// Miroir de supabase/migrations/20261206_journey.sql

export type JourneyStepStatus = "termine" | "en-cours" | "a-venir" | "a-confirmer" | "objectif";
export type JourneyImportance = "log" | "checkpoint" | "territory" | "boss" | "victory" | "treasure";
export type JourneyTextStatus = "brouillon" | "soumis" | "valide";

export interface JourneyChapter {
  id: string;
  talent_id: string;
  position: number;
  no: string;
  name: string;
  period: string;
  place: string;
  coords: string;
  visibility: "revealed" | "partial" | "fog";
  island: { x: number; z: number; r: number };
  seed: number;
}

export interface JourneyStep {
  id: string;
  talent_id: string;
  slug: string;
  chapter_id: string;
  position: number;
  date: string | null;
  date_label: string;
  place: string;
  title: string;
  summary: string;
  status: JourneyStepStatus;
  importance: JourneyImportance;
  /** « Ce qui s'est passé » — écrit par le management */
  facts: string;
  source: string;
  /** « Le mot de Tidiane » — première personne, écrit ou validé par le talent */
  talent_text: string | null;
  talent_text_status: JourneyTextStatus;
  talent_text_written_by: "talent" | "management";
  talent_text_validated_at: string | null;
  talent_text_feedback: string | null;
  result: string | null;
  result_verified: boolean;
  result_source: string | null;
  episode_no: number | null;
  published: boolean;
  updated_at: string;
}

export interface JourneyMedia {
  id: string;
  step_id: string;
  kind: "photo" | "video" | "link";
  storage_path: string | null;
  url: string | null;
  site_key: string | null;
  label: string | null;
  alt: string | null;
  /** point d'intérêt en % (où se trouve le visage) */
  focus_x: number;
  focus_y: number;
  is_cover: boolean;
  is_illustration: boolean;
  is_public: boolean;
  position: number;
}

export const STATUS_LABEL: Record<JourneyStepStatus, string> = {
  termine: "Terminé",
  "en-cours": "En cours (Tidiane est ici)",
  "a-venir": "À venir",
  "a-confirmer": "À confirmer",
  objectif: "Objectif",
};

export const IMPORTANCE_LABEL: Record<JourneyImportance, string> = {
  log: "Petite étape du quotidien",
  checkpoint: "Moment marquant",
  territory: "Étape en cours",
  boss: "Grand rendez-vous (combat, gala)",
  victory: "Résultat officiel",
  treasure: "Objectif final",
};

export const TEXT_STATUS_LABEL: Record<JourneyTextStatus, string> = {
  brouillon: "Brouillon",
  soumis: "À valider par le talent",
  valide: "Validé, visible sur le site",
};
