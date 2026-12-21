import { Component, type ReactNode, useContext, Suspense } from "react";
import { useLocation } from "react-router";
import { AppContext } from "../contexts/AppContext";
import PageLoader from "../components/Common/PageLoader";
import type { AppLanguage } from "../lang/traduction";

type Props={children:ReactNode;lang:AppLanguage;darkMode:boolean};
class RouteErrorBoundary extends Component<Props,{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){
    const {lang,darkMode,children}=this.props;
    if(!this.state.failed)return children;
    return (
      <div role="alert" className={`flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center ${darkMode?"bg-darkBg text-gray-300":"bg-myLightGray text-gray-700"}`}>
        <p>{lang==="fr"?"Impossible de charger cette page.":"Could not load this page."}</p>
        <button type="button" className="rounded-md bg-secondary px-4 py-2 text-myWhite hover:bg-primary" onClick={()=>window.location.reload()}>
          {lang==="fr"?"Recharger la page":"Reload page"}
        </button>
      </div>
    );
  }
}
export default function RouteLoadBoundary({children}:{children:ReactNode}){
  const {pathname}=useLocation();
  const {lang,darkMode}=useContext(AppContext);
  return (
    <RouteErrorBoundary key={pathname} lang={lang} darkMode={darkMode}>
      <Suspense fallback={<PageLoader lang={lang} darkMode={darkMode}/>}>{children}</Suspense>
    </RouteErrorBoundary>
  );
}
