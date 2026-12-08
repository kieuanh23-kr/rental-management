'use client';

import {
  useEffect,
  useRef,
  useState,
} from 'react';

import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Menu, Loader2 } from 'lucide-react';

import ModerationActionDialog, {
  type SingleModerationAction,
} from '@/components/moderation/ModerationActionDialog';

import {
  getAdminPostDetail,
} from '@/services/moderation.service';

import type {
  AdminPostListItem,
  AdminPostDetail,
} from '@/types/moderation';

interface AdminPostActionMenuProps {
  post: AdminPostListItem;
  pending?: boolean;
  detailUrl: string;
  onChanged: (message?: string) => void;
}

interface MenuPosition {
  top: number;
  left: number;
}

interface DialogData {
  post: AdminPostDetail;
  action: SingleModerationAction;
}

const MENU_ITEM_CLASS =
  'block w-full rounded px-4 py-2 text-left text-sm font-semibold hover:bg-brand-pale';

export default function AdminPostActionMenu({
  post,
  pending = false,
  detailUrl,
  onChanged,
}: AdminPostActionMenuProps) {
  const buttonRef =
    useRef<HTMLButtonElement>(null);

  const menuRef =
    useRef<HTMLDivElement>(null);

  const loadingRef = useRef(false);

  const [position, setPosition] =
    useState<MenuPosition | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState('');

  const [dialogData, setDialogData] =
    useState<DialogData | null>(null);

  /* Điều kiện hiển thị thao tác */

  const canApprove =
    !post.isDeleted &&
    post.moderationStatus === 'PENDING' &&
    Boolean(post.currentSubmission);

  const canReject = canApprove;

  const canRestrict =
    !pending &&
    !post.isDeleted &&
    post.moderationStatus === 'APPROVED' &&
    post.restrictionStatus === 'UNRESTRICTED';

  /* Đóng menu khi click bên ngoài */

  useEffect(() => {
    if (!position) return;

    function handleOutsideClick(
      event: PointerEvent,
    ) {
      const target = event.target as Node;

      if (
        !buttonRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setPosition(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setPosition(null);
        buttonRef.current?.focus();
      }
    }

    function closeMenu() {
      setPosition(null);
    }

    document.addEventListener(
      'pointerdown',
      handleOutsideClick,
    );

    document.addEventListener(
      'keydown',
      handleKeyDown,
    );

    window.addEventListener(
      'resize',
      closeMenu,
    );

    window.addEventListener(
      'scroll',
      closeMenu,
      true,
    );

    menuRef.current
      ?.querySelector<HTMLElement>('a, button')
      ?.focus({ preventScroll: true });

    return () => {
      document.removeEventListener(
        'pointerdown',
        handleOutsideClick,
      );

      document.removeEventListener(
        'keydown',
        handleKeyDown,
      );

      window.removeEventListener(
        'resize',
        closeMenu,
      );

      window.removeEventListener(
        'scroll',
        closeMenu,
        true,
      );
    };
  }, [position]);

  /* Mở hoặc đóng Context Menu */

  function toggleMenu() {
    if (position) {
      setPosition(null);
      return;
    }

    if (!buttonRef.current) return;

    const rect =
      buttonRef.current.getBoundingClientRect();

    const menuWidth = 180;

    const itemCount =
      1 +
      Number(canApprove) +
      Number(canReject) +
      Number(canRestrict);

    const menuHeight = itemCount * 40 + 16;

    const spaceBelow =
      window.innerHeight - rect.bottom;

    const top =
      spaceBelow >= menuHeight + 8
        ? rect.bottom + 6
        : Math.max(8, rect.top - menuHeight - 6);

    const left = Math.max(
      8,
      Math.min(
        rect.right - menuWidth,
        window.innerWidth - menuWidth - 8,
      ),
    );

    setError('');

    setPosition({
      top,
      left,
    });
  }

  /* Chuẩn bị dữ liệu mở modal */

  async function openActionDialog(
    action: SingleModerationAction,
  ) {
    if (loadingRef.current) return;

    setPosition(null);
    setError('');

    loadingRef.current = true;
    setLoading(true);

    try {
      const detail =
        await getAdminPostDetail(post.id);

      /* Kiểm tra phiên bản dữ liệu */

      const hasChanged =
        detail.contentVersion !== post.contentVersion ||
        detail.restrictionVersion !==
          post.restrictionVersion ||
        detail.currentSubmission?.id !==
          post.currentSubmission?.id;

      if (hasChanged) {
        throw new Error(
          'Thông tin bài đăng đã thay đổi. Vui lòng tải lại danh sách.',
        );
      }

      /* Kiểm tra quyền thao tác từ Backend */

      const allowed =
        action === 'APPROVE'
          ? detail.allowedActions?.canApprove
          : action === 'REJECT'
            ? detail.allowedActions?.canReject
            : detail.allowedActions?.canRestrict;

      if (!allowed) {
        throw new Error(
          'Bài đăng hiện không đáp ứng điều kiện thực hiện thao tác.',
        );
      }

      setDialogData({
        post: detail,
        action,
      });
    } catch (requestError: unknown) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Không thể tải thông tin bài đăng.',
      );
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <>
      {/* Icon thao tác */}

      <button
        ref={buttonRef}
        type="button"
        aria-label={`Thao tác bài đăng ${post.id}`}
        aria-expanded={Boolean(position)}
        title="Thao tác"
        disabled={loading}
        onClick={toggleMenu}
        className="inline-flex rounded p-2 hover:bg-brand-pale hover:text-brand disabled:cursor-wait disabled:opacity-50"
      >
        {loading ? (
          <Loader2
            size={22}
            className="animate-spin"
          />
        ) : (
          <Menu size={22} />
        )}
      </button>

      {/* Context Menu */}

      {position &&
        createPortal(
          <div
            ref={menuRef}
            aria-label="Danh sách thao tác bài đăng"
            className="fixed z-[100] w-[180px] rounded-md border border-gray-200 bg-white py-2 text-gray-900 shadow-lg"
            style={{
              top: position.top,
              left: position.left,
            }}
          >
            <Link
              href={detailUrl}
              onClick={() => setPosition(null)}
              className={MENU_ITEM_CLASS}
            >
              Xem chi tiết
            </Link>

            {canApprove && (
              <button
                type="button"
                className={MENU_ITEM_CLASS}
                onClick={() =>
                  openActionDialog('APPROVE')
                }
              >
                Phê duyệt
              </button>
            )}

            {canReject && (
              <button
                type="button"
                className={MENU_ITEM_CLASS}
                onClick={() =>
                  openActionDialog('REJECT')
                }
              >
                Từ chối
              </button>
            )}

            {canRestrict && (
              <button
                type="button"
                className={`${MENU_ITEM_CLASS} text-danger`}
                onClick={() =>
                  openActionDialog('RESTRICT')
                }
              >
                Hạn chế
              </button>
            )}
          </div>,
          document.body,
        )}

      {/* Thông báo lỗi */}

      {error && (
        <div
          role="alert"
          className="mt-2 max-w-[200px] space-y-1 text-xs text-danger"
        >
          <p>{error}</p>

          <button
            type="button"
            className="font-bold underline"
            onClick={() => {
              setError('');
              onChanged();
            }}
          >
            Tải lại danh sách
          </button>
        </div>
      )}

      {/* Modal kiểm duyệt */}

      {dialogData && (
        <ModerationActionDialog
          key={`${dialogData.post.id}-${dialogData.action}`}
          post={dialogData.post}
          action={dialogData.action}
          onClose={() => setDialogData(null)}
          onSuccess={(message) => {
            setDialogData(null);
            onChanged(message);
          }}
          onRefresh={() => {
            setDialogData(null);
            onChanged();
          }}
        />
      )}
    </>
  );
}