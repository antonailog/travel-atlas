import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Toaster } from "sonner";
import { useRoute } from "@/lib/route";
import { TopBar, SidePanel, FavPage } from "@/components/Shell";
import { Home } from "@/components/Home";
import { DestPage } from "@/components/DestPage";
import { FlyLayer } from "@/components/ui/bits";
import { NoteLayer } from "@/components/Notes";

export default function App() {
  const route = useRoute();
  const dest = route.startsWith("/d/") ? route.slice(3) : null;
  const fav = route === "/fav";
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }); }, [route]);
  return (
    <>
      <TopBar />
      <div className={fav ? "" : "grid grid-cols-[minmax(0,1fr)_auto]"}>
        <main className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.div key={route} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
              {fav ? <FavPage /> : dest ? <DestPage k={dest} /> : <Home />}
            </motion.div>
          </AnimatePresence>
        </main>
        {!fav && <SidePanel />}
      </div>
      <FlyLayer />
      <NoteLayer />
      {/* 详情弹窗开着时页面不接点击，提示条单独打开，「撤销」才点得动 */}
      <Toaster position="bottom-center" style={{ pointerEvents: "auto" }} toastOptions={{ className: "!rounded-2xl !bg-ink !text-white !border-0", descriptionClassName: "!text-white/70" }} />
    </>
  );
}
