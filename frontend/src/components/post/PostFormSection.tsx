import type { ReactNode } from 'react';

interface PostFormSectionProps {
  title: string;
  children: ReactNode;
}

export default function PostFormSection({
  title,
  children,
}: PostFormSectionProps) {
  return (
    <section className="kk-card px-6 py-8 sm:px-[60px] sm:py-10">
      <h2 className="kk-section-title mb-6">
        {title}
      </h2>

      <div className="space-y-6">
        {children}
      </div>
    </section>
  );
}