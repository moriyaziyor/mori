import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, CornerDownRight, MessageCircle, Send } from 'lucide-react';
import { useMori } from '../context/MoriContext';
import { formatTurkishDate } from '../utils/storage';

const PAGE_SIZE = 3;

export function AnonymousQuestionSection() {
  const { questions, submitAnonymousQuestion } = useMori();
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [page, setPage] = useState(1);

  const answeredQuestions = questions.filter((q) => q.status === 'answered' && q.answer.trim());
  const totalPages = Math.max(1, Math.ceil(answeredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const shownQuestions = answeredQuestions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (clean.length < 2) {
      setFeedback({ type: 'error', msg: 'Lütfen en az 2 karakterlik bir mesaj yazın.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await submitAnonymousQuestion(clean);
      setText('');
      setFeedback({
        type: 'success',
        msg: 'Sorun anonim olarak yazara iletildi. Yanıtlandığında burada listelenecek.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'Gönderilirken bir hata oluştu.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-8 rounded-[12px] bg-[#18181C] border border-white/[0.06] p-5 sm:p-7">
      <div className="flex items-center gap-2.5 mb-4">
        <MessageCircle className="w-5 h-5 text-[#DA1884]" />
        <h2 className="font-display font-bold text-lg sm:text-xl text-[#DA1884]">
          Anonim Soru Sor
        </h2>
      </div>

      <form onSubmit={handleSubmit}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={600}
          rows={3}
          placeholder="Yazara sormak istediğin ne var?"
          className="w-full rounded-[12px] bg-[#0D0D0F] border border-white/10 focus:border-[#DA1884] focus:outline-none p-4 text-sm text-white placeholder:text-white/40 resize-none transition-colors"
        />
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-h-[20px]">
            {feedback && (
              <p
                className={`text-xs ${
                  feedback.type === 'success' ? 'text-[#F06AB4]' : 'text-rose-400'
                }`}
              >
                {feedback.msg}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="self-end inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] disabled:opacity-50 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Gönderiliyor...' : 'Gönder'}</span>
          </button>
        </div>
      </form>

      {answeredQuestions.length > 0 && (
        <div className="mt-7 pt-6 border-t border-white/[0.06] space-y-5">
          {shownQuestions.map((item) => (
            <article
              key={item.id}
              className="pb-5 border-b border-white/[0.05] last:border-b-0 last:pb-0"
            >
              <p className="text-xs text-white/45 tabular-nums">
                Anonim · {formatTurkishDate(item.createdAtMs)}
              </p>
              <p className="text-[15px] text-white font-medium mt-1.5 leading-relaxed">
                {item.question}
              </p>
              <div className="mt-3 rounded-[12px] bg-[#121216] px-4 py-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F06AB4]">
                  <CornerDownRight className="w-3.5 h-3.5 text-[#DA1884]" />
                  <span>Yazarın yanıtı</span>
                </div>
                <p className="text-sm text-white/80 mt-1.5 leading-relaxed">{item.answer}</p>
              </div>
            </article>
          ))}

          {totalPages > 1 && (
            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#0D0D0F] border border-white/10 hover:border-[#DA1884]/50 disabled:opacity-35 px-3.5 py-2 text-xs font-medium text-white/80 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Önceki</span>
              </button>

              <span className="text-xs text-white/55 tabular-nums">
                {safePage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#0D0D0F] border border-white/10 hover:border-[#DA1884]/50 disabled:opacity-35 px-3.5 py-2 text-xs font-medium text-white/80 transition-colors"
              >
                <span>Sonraki</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
