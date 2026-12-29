import { logo } from "@/features/motion/animations";
import { Lottie } from "@/features/motion/Lottie";
import { Mascot } from "./Mascot";

/** The name, with the mascot as its "O". */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center text-[1.7rem] leading-none font-bold ${className}`}>
      <span className="sr-only">Own Chat</span>
      <Lottie animation={logo} className="mt-0.5 size-8">
        <Mascot />
      </Lottie>
      <span aria-hidden className="-ml-px tracking-tight">
        wn Chat
      </span>
    </span>
  );
}
