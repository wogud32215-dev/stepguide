import Link from "next/link";
import { ImagePlusIcon, MonitorPlayIcon } from "lucide-react";

const actions = [
  {
    href: "/record",
    icon: MonitorPlayIcon,
    title: "화면 녹화로 시작",
    description: "브라우저 화면을 공유하면 화면이 바뀔 때마다 스텝이 자동으로 캡처됩니다.",
  },
  {
    href: "/record?mode=upload",
    icon: ImagePlusIcon,
    title: "이미지로 만들기",
    description: "스크린샷을 붙여넣거나 드래그앤드롭해서 스텝을 만듭니다.",
  },
] as const;

export function StartActions() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {actions.map(({ href, icon: Icon, title, description }) => (
        <Link
          key={href}
          href={href}
          className="group flex items-start gap-4 rounded-xl p-5 ring-1 ring-foreground/10 transition-colors hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Icon className="size-5" />
          </span>
          <span className="flex flex-col gap-1">
            <span className="font-medium">{title}</span>
            <span className="text-sm text-muted-foreground">{description}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
