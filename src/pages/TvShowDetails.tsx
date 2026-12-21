import { useLocation, useParams } from "react-router";
import MediaDetailsPage from "../components/MediaDetails/MediaDetailsPage";
export default function TvShowDetails() {
  const { tvShowId } = useParams();
  const country: unknown = useLocation().state?.watchCountry;
  return <MediaDetailsPage key={"tv:"+tvShowId} kind="tv" id={tvShowId} watchCountry={typeof country==="string"?country:undefined}/>;
}
