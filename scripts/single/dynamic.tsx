/** Stands in for `next/dynamic` in the single-file build, which does not contain Next.js. */
import { lazy, Suspense, type ComponentType, type ReactNode } from "react";

type Module<P> = ComponentType<P> | { default: ComponentType<P> };

export default function dynamic<P extends object>(
  load: () => Promise<Module<P>>,
  { loading }: { loading?: () => ReactNode; ssr?: boolean } = {},
) {
  const Part = lazy(async () => {
    const loaded = await load();
    return "default" in loaded ? loaded : { default: loaded };
  });
  return function Dynamic(props: P) {
    return (
      <Suspense fallback={loading?.()}>
        <Part {...props} />
      </Suspense>
    );
  };
}
