import NavBar from "../components/Navigation/NavBar";
import { BrowserRouter, Route, Routes } from "react-router";
import { lazy, useContext } from "react";
import RouteLoadBoundary from "./RouteLoadBoundary";
import RouteMetadata from "../seo/RouteMetadata";
import { AppContext } from "../contexts/AppContext";
import { UserContext } from "../contexts/UserContext";
import Footer from "../components/Navigation/Footer";
import ScrollToTop from "../components/Common/ScrollToTop";

const Home = lazy(() => import("../pages/Home"));
const Login = lazy(() => import("../pages/Login"));
const SignUp = lazy(() => import("../pages/SignUp"));
const Error404 = lazy(() => import("../pages/Error404"));
const UserLists = lazy(() => import("../pages/UserLists"));
const UserProfile = lazy(() => import("../pages/UserProfile"));
const ListEdition = lazy(() => import("../pages/ListEdition"));
const BrowseLists = lazy(() => import("../pages/BrowseLists"));
const MoviesSearch = lazy(() => import("../pages/MoviesSearch"));
const MovieDetails = lazy(() => import("../pages/MovieDetails"));
const YoutubeSearch = lazy(() => import("../pages/YoutubeSearch"));
const TvShowsSearch = lazy(() => import("../pages/TvShowsSearch"));
const TvShowDetails = lazy(() => import("../pages/TvShowDetails"));
const PodcastsSearch = lazy(() => import("../pages/PodcastsSearch"));
const UserLikedLists = lazy(() => import("../pages/UserLikedLists"));
const ListDetails = lazy(() => import("../pages/ListDetails"));
const AdminDashboard = lazy(() => import("../pages/AdminDashboard"));
const Notifications = lazy(() => import("../pages/Notifications"));
const ForgottenPassword = lazy(() => import("../pages/ForgottenPassword"));
const ResetPassword = lazy(() => import("../pages/ResetPassword"));
const AboutUs = lazy(() => import("../pages/AboutUs"));
const ContactUs = lazy(() => import("../pages/ContactUs"));
const BingeBuddy = lazy(() => import("../pages/BingeBuddy"));

export default function PublicRoutes() {
  const {lang} = useContext(AppContext);
  const { user, authReady } = useContext(UserContext);

  // Avoid briefly presenting a private route as 404 before the cookie
  // session has been restored after a page reload.
  if (!authReady) return null;

  return (
    <BrowserRouter>
      <ScrollToTop />
      <RouteMetadata />
      <a href="#cto-main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-secondary focus:px-4 focus:py-2 focus:text-myWhite"
        onClick={event => {event.preventDefault();document.getElementById("cto-main")?.focus();}}>
        {lang === "fr" ? "Aller au contenu principal" : "Skip to main content"}
      </a>
      <NavBar />
      <main id="cto-main" tabIndex={-1}>
      <RouteLoadBoundary>
      <Routes>
        {/* --- PUBLIC ROUTES --- */}
        <>
          {/* BASICS */}
          <Route path="/" element={<Home />} />
          <Route path="*" element={<Error404 />} />
          <Route path="/aboutUs" element={<AboutUs />} />
          <Route path="/contactUs" element={<ContactUs />} />

          {/* SEARCH */}
          <Route path="moviesSearch" element={<MoviesSearch />} />
          <Route path="showsSearch" element={<TvShowsSearch />} />
          <Route path="youtubeSearch" element={<YoutubeSearch />} />
          <Route path="podcastsSearch" element={<PodcastsSearch />} />
          <Route path="bingeBuddy" element={<BingeBuddy />} />

          {/* CONTENT DETAILS */}
          <Route path="movieDetails/:movieId" element={<MovieDetails />} />
          <Route path="tvDetails/:tvShowId" element={<TvShowDetails />} />

          {/* BROWSE LISTS */}
          <Route path="browseLists" element={<BrowseLists />} />
          <Route path="browseLists/:userId" element={<BrowseLists />} />
          <Route path="listDetails/:id" element={<ListDetails />} />

          {/* AUTHENTICATION */}
          <Route path="login" element={<Login />} />
          <Route path="signup" element={<SignUp />} />
          <Route path="forgottenPassword" element={<ForgottenPassword />} />
          <Route path="reset-password/:token" element={<ResetPassword />} />
        </>

        {/* --- PRIVATE ROUTES --- */}
        {user && user?.id !== 0 && (
          <>
            {/* USER */}
            <Route path="userProfile" element={<UserProfile />} />
            <Route path="userLists" element={<UserLists />} />
            <Route path="userLikedLists" element={<UserLikedLists />} />

            {/* LIST EDITION */}
            <Route path="listEdition/:listId" element={<ListEdition />} />

            {/* USER NOTIFICATIONS */}
            <Route path="notifications/:id" element={<Notifications />} />
          </>
        )}

        {/* --- ADMIN ROUTES --- */}
        {user && user?.role === "admin" && (
          <>
            <Route path="adminDashboard" element={<AdminDashboard />} />
          </>
        )}
      </Routes>
      </RouteLoadBoundary>
      </main>
      <Footer />
    </BrowserRouter>
  );
}
