import { PanelLeft, Menu } from "lucide-react";
import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from "react";
import { Button } from "../button";
import { Dialog, DialogTitle, DialogContent } from "../dialog";

const Navigation = createContext({
  small: false,
  visible: false,
  toggle: () => {},
  close: () => {},
});
export function SidebarProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [small, setSmall] = useState(
    () => matchMedia("(max-width: 860px)").matches,
  );
  useEffect(() => {
    const mq = matchMedia("(max-width: 860px)");
    function resize() {
      setSmall(mq.matches);
      setMobile(false);
    }
    mq.addEventListener("change", resize);
    return () => mq.removeEventListener("change", resize);
  }, []);
  const visible = small ? mobile : !collapsed;
  const toggle = () => (small ? setMobile(!mobile) : setCollapsed(!collapsed));
  return (
    <Navigation.Provider
      value={{ small, visible, toggle, close: () => setMobile(false) }}
    >
      <div className="workspace full">{children}</div>
    </Navigation.Provider>
  );
}
export function Sidebar({ children }: { children: ReactNode }) {
  const { visible, small, close } = useContext(Navigation);
  if (small)
    return (
      <Dialog open={visible} onOpenChange={close}>
        <DialogContent aria-describedby={undefined} className="mobile-aside">
          <DialogTitle className="sr-only">Navigation</DialogTitle>
          <aside
            className="rail"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a,button")) close();
            }}
          >
            {children}
          </aside>
        </DialogContent>
      </Dialog>
    );
  return (
    <aside className={visible ? "rail" : "rail compact"}>
      <div className="rail-panel">{children}</div>
    </aside>
  );
}
export function SidebarTrigger() {
  const { small, visible, toggle } = useContext(Navigation);
  return (
    <>
      {small && (
        <a
          className="mobile-mark"
          href="#home"
          aria-label="Roster home"
          onClick={() => window.scrollTo(0, 0)}
        >
          <img src="/mark.svg" alt="" width="24" height="24" />
        </a>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-expanded={visible}
        aria-label="Toggle navigation"
        title={visible ? "Collapse sidebar" : "Expand sidebar"}
        onClick={toggle}
      >
        {small ? <Menu /> : <PanelLeft />}
      </Button>
    </>
  );
}
export function SidebarInset({ children }: { children: ReactNode }) {
  return <div className="inset min-w-0">{children}</div>;
}
