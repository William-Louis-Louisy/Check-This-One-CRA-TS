import { useLocation, useParams } from "react-router";
import MediaDetailsPage from "../components/MediaDetails/MediaDetailsPage";
export default function MovieDetails() {
  const { movieId } = useParams();
  const country: unknown = useLocation().state?.watchCountry;
  return <MediaDetailsPage key={"movie:"+movieId} kind="movie" id={movieId} watchCountry={typeof country==="string"?country:undefined}/>;
}
