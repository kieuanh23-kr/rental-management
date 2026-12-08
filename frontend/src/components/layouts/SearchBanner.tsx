'use client';

import { useState } from 'react';

export default function SearchBanner() {
  const [keyword, setKeyword] =
    useState('');

  const [notice, setNotice] =
    useState(false);

  return (
    <section className="bg-brand px-5 py-10 text-center text-white">
      <h1 className="mb-8 text-2xl font-bold md:text-[40px] md:leading-tight">
        Tìm kiếm nhà trọ, phòng trọ
      </h1>

      <form
        className="mx-auto flex max-w-[1190px] items-center rounded-full bg-white p-2"
        onSubmit={(event) => {
          event.preventDefault();
          setNotice(true);
        }}
      >
        <input
          aria-label="Từ khóa tìm kiếm nhà trọ"
          value={keyword}
          onChange={(event) => {
            setKeyword(
              event.target.value,
            );
            setNotice(false);
          }}
          placeholder="Nhập từ khóa tìm kiếm"
          className="min-w-0 flex-1 rounded-full bg-transparent px-4 text-body text-neutral outline-none"
        />

        <button
          type="submit"
          className="rounded-full bg-positive px-7 py-2.5 font-bold text-white"
        >
          Tìm kiếm
        </button>
      </form>

      {notice && (
        <p
          role="status"
          className="mt-3 text-supporting"
        >
          Chức năng tìm kiếm nhà trọ
          đang được phát triển.
        </p>
      )}
    </section>
  );
}