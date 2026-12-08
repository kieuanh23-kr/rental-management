import LoginForm from '@/components/auth/LoginForm';

export default function AdminLoginPage() {
  return (
    <main className="min-h-screen bg-surface md:grid md:grid-cols-[54.7%_45.3%]">
      <section className="flex items-center justify-center bg-brand px-8 py-16 text-center text-white md:min-h-screen">
        <div>
          <div className="text-5xl font-bold md:text-[80px] lg:text-[100px] xl:text-[128px]">
            KaKuyng
          </div>

          <p className="mt-8 text-lg font-bold lg:text-2xl">
            Nền tảng tìm kiếm phòng trọ uy tín
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-12">
        <LoginForm admin />
      </section>
    </main>
  );
}