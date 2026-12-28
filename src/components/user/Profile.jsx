import { API_URL } from "../../api";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    ArrowLeftIcon, HeartFillIcon, HeartIcon, MailIcon, RepoIcon,
    SearchIcon, SignOutIcon
} from "@primer/octicons-react";
import { useAuth } from "../../authContext";
import logo from "../../assets/knitLogo.png";
import "./profile.css";
import RepositoryHeatmap from "./RepositoryHeatmap";

async function request(path, options) {
    const response = await fetch(API_URL + "/me/" + path, {
        ...options,
        headers: { Authorization: "Bearer " + localStorage.getItem("token") }
    });
    if (!response.ok) throw new Error("Request failed", { cause: response.status });
    if (response.status !== 204) return response.json();
}

export default function Profile() {
    const { setCurrentUser } = useAuth();
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);
    const [showStars, setShowStars] = useState(false);
    const [query, setQuery] = useState("");
    const [saving, setSaving] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        request("profile", { signal: controller.signal })
            .then(setProfile)
            .catch(err => {
                if (!controller.signal.aborted) setError(err.cause === 401 ? "expired" : "load");
            });
        return () => controller.abort();
    }, [attempt]);

    function signOut() {
        localStorage.removeItem("token");
        localStorage.removeItem("userId");
        setCurrentUser(null);
        navigate("/auth", { replace: true });
    }

    async function toggleStar(id, starred) {
        setSaving(id);
        setError("");
        try {
            await request("stars/" + id, { method: starred ? "DELETE" : "PUT" });
            setProfile(previous => ({
                ...previous,
                starRepos: starred
                    ? previous.starRepos.filter(item => item !== id)
                    : [...(previous.starRepos ?? []), id]
            }));
        } catch (err) {
            setError(err.cause === 401 ? "expired" : "save");
        } finally {
            setSaving(null);
        }
    }

    const stars = new Set(profile?.starRepos);
    const repositories = profile?.repositories ?? [];
    const owned = repositories.filter(repo => repo.owner === profile._id);
    const starred = repositories.filter(repo => stars.has(repo._id));
    const search = query.trim().toLowerCase();
    const results = (showStars ? starred : owned).filter(repo =>
        repo.name.toLowerCase().includes(search)
    );

    return (
        <main className="profile-page">
            <nav aria-label="Profile navigation">
                <Link to="/"><ArrowLeftIcon /> Dashboard</Link>
                <Link to="/" className="profile-logo" aria-label="Knit home"><img src={logo} alt="" /></Link>
                <button onClick={signOut}><SignOutIcon /> Sign out</button>
            </nav>
            {error === "expired" ? (
                <div className="profile-notice" role="alert">
                    Your session has expired. <button onClick={signOut}>Sign in again</button>
                </div>
            ) : error === "load" ? (
                <div className="profile-notice" role="alert">
                    Could not load your profile.
                    <button onClick={() => { setError(""); setAttempt(n => n + 1); }}>Retry</button>
                </div>
            ) : !profile ? (
                <p className="profile-notice" role="status">Loading profile…</p>
            ) : (
                <>
                    <header className="profile-hero">
                        <div className="profile-initial" aria-hidden="true">
                            {Array.from(profile.username)[0]?.toUpperCase() || "?"}
                        </div>
                        <div>
                            <h1>{profile.username}</h1>
                            <p><MailIcon /> {profile.email}</p>
                        </div>
                    </header>
                    <div className="profile-tools">
                        <div role="group" aria-label="Repository view">
                            <button aria-pressed={!showStars} onClick={() => setShowStars(false)}>
                                <RepoIcon /> Repositories <span>{owned.length}</span>
                            </button>
                            <button aria-pressed={showStars} onClick={() => setShowStars(true)}>
                                <HeartIcon /> Starred <span>{starred.length}</span>
                            </button>
                        </div>
                        <label>
                            <SearchIcon />
                            <input type="search" aria-label="Find a repository" placeholder="Find a repository"
                                value={query} onChange={event => setQuery(event.target.value)} />
                        </label>
                    </div>
                    {error === "save" && <p role="alert">Could not save that change. Please try again.</p>}
                    <section className="profile-grid" aria-label={showStars ? "Starred repositories" : "Your repositories"}>
                        {results.map(repo => {
                            const liked = stars.has(repo._id);
                            const Heart = liked ? HeartFillIcon : HeartIcon;
                            return (
                                <article key={repo._id}>
                                    <h2><RepoIcon size={20} />{repo.name}</h2>
                                    <button className="repo-heart" aria-label={"Star " + repo.name}
                                        aria-pressed={liked} disabled={saving !== null}
                                        title={liked ? "Unstar repository" : "Star repository"}
                                        onClick={() => toggleStar(repo._id, liked)}>
                                        <Heart size={19} />
                                    </button>
                                    <p>{repo.description || "No description yet."}</p>
                                </article>
                            );
                        })}
                        {!results.length && (
                            <div className="profile-notice" role="status">
                                {search ? "No matching repositories." : showStars
                                    ? "No stars yet. Tap a heart to save a repository here."
                                    : "You don’t have any repositories yet."}
                                {search ? <button onClick={() => setQuery("")}>Clear search</button>
                                    : <Link to="/">Explore repositories</Link>}
                            </div>
                        )}
                    </section>
                    <RepositoryHeatmap repositories={owned} />
                </>
            )}
        </main>
    );
}
