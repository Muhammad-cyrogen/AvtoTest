export interface QuestionOption {
  id: string;
  question_id: string;
  option_label: 'A' | 'B' | 'C' | 'D';
  option_text: string;
  is_correct: boolean;
}

export interface Question {
  id: string;
  order_index: number;
  topic_title: string;
  question_text: string;
  explanation_text: string;
  rule_reference: string;
  illustration_key: string | null;
  question_options: QuestionOption[];
}

export interface AttemptAnswerPayload {
  question_id: string;
  selected_option_id: string;
  selected_label: string;
  is_correct: boolean;
}

export interface QuizResultData {
  attemptId: string | null;
  savedToSupabase: boolean;
  saveError: string | null;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  percentage: number;
  questions: Question[];
  selectedOptionIds: Record<string, string>;
}
