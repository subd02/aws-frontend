import { API_URL } from "../../api";
import { useEffect, useState } from "react";
import { HeartIcon, HeartFillIcon, PersonIcon, SearchIcon } from "@primer/octicons-react";
import { Link } from "react-router-dom";
import "./dashboard.css";

async function requestStars(path = "", method = "GET") {
    const response = await fetch(API_URL + "/me/stars" + path, {
        method,
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    if (response.status === 401) throw new Error("Sign in again to manage stars.");
    if (!response.ok) throw new Error("Could not sync stars.");
    if (method === "GET") return response.json();
}

function starMessage(error) {
    return error instanceof TypeError ? "Could not connect to the server." : error.message;
}

const Dashboard = () => {
    const [repositories, setRepositories] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [suggestedRepositories, setSuggestedRepositories] = useState([]);
    const [searchResults, setSearchResults] = useState([]);
    const [stars, setStars] = useState(null);
    const [saving, setSaving] = useState([]);
    const [starError, setStarError] = useState("");

    async function loadStars() {
        setStarError("");
        try {
            setStars(await requestStars());
        } catch (error) {
            setStarError(starMessage(error));
        }
    }

    async function toggleStar(id, starred) {
        setSaving(ids => [...ids, id]);
        setStarError("");
        try {
            await requestStars("/" + id, starred ? "DELETE" : "PUT");
            setStars(ids => starred ? ids.filter(item => item !== id) : [...ids, id]);
        } catch (error) {
            setStarError(starMessage(error));
        } finally {
            setSaving(ids => ids.filter(item => item !== id));
        }
    }

    useEffect(() => {
        const userId = localStorage.getItem("userId");


        const fetchRepositories = async () => {
            try {
                const response = await fetch(`${API_URL}/repo/user/${userId}`);

                const data = await response.json();
                setRepositories(Array.isArray(data?.repository) ? data.repository : []);
            }
            catch (err) {
                console.log("Error while fetching repos:", err);
            }
        }


        const fetchSuggestedRepositories = async () => {
            try {
                const response = await fetch(`${API_URL}/repo/all`);

                const data = await response.json();
                setSuggestedRepositories(Array.isArray(data) ? data : []);
            }
            catch (err) {
                console.log("Error while fetching repos:", err);
            }
        }

        loadStars();
        fetchRepositories();
        fetchSuggestedRepositories();
    }, [])
    useEffect(() => {
        if (searchQuery == "") {
            setSearchResults(repositories)
        } else {
            const filteredRepoo = repositories.filter((repo) => repo.name.toLowerCase().includes(searchQuery.toLowerCase()))
            setSearchResults(filteredRepoo)
        }
    }, [searchQuery, repositories])
    return (
        <section className="dashboard">
            <Link className="dashboard-avatar" to="/profile" aria-label="View profile" title="View profile">
                <PersonIcon size={22} />
            </Link>
            <aside className="dashboard-suggestions">
                <h3>Suggested Repositories</h3>
                {starError && <p className="star-error" role="alert">
                    {starError} {!stars && <button onClick={loadStars}>Retry</button>}
                </p>}
                {suggestedRepositories.map((repo) => {
                    const starred = stars?.includes(repo._id) ?? false;
                    const Heart = starred ? HeartFillIcon : HeartIcon;
                    return (
                        <div className="dashboard-repo" key={repo._id}>
                            <h4 className="repo-name">{repo.name}</h4>
                            <h4 className="repo-description">{repo.description}</h4>
                            <button className="repo-heart" type="button"
                                aria-label={`Star ${repo.name}`} aria-pressed={starred}
                                title={starred ? "Unstar repository" : "Star repository"}
                                disabled={!stars || saving.includes(repo._id)}
                                onClick={() => toggleStar(repo._id, starred)}>
                                <Heart size={19} />
                            </button>

                        </div>
                    )
                })}
            </aside>
            <main className="dashboard-repositories">
                <h2>Your Repositories</h2>
                <div id="search">
                    <SearchIcon size={18} />
                    <input type="search" aria-label="Search your repositories" value={searchQuery}
                        placeholder="Search your repositories" onChange={(e) => setSearchQuery(e.target.value)} />
                </div>
                {searchResults.map((repo) => {
                    return (
                        <div className="dashboard-repo" key={repo._id}>
                            <h4 className="repo-name">{repo.name}</h4>
                            <h4 className="repo-description">{repo.description}</h4>

                        </div>
                    )
                })}
            </main>
            <aside className="dashboard-events">
                <h3 id="events-heading">Upcoming events</h3>
                <ul className="event-list" tabIndex={0} aria-labelledby="events-heading">
                    <li>
                        <time dateTime="2027-01-08"><span>Jan</span>08</time>
                        <p>Open source kickoff<small>10:00 AM · Online</small></p>
                    </li>
                    <li>
                        <time dateTime="2027-01-14"><span>Jan</span>14</time>
                        <p>Git branching lab<small>2:30 PM · Workshop</small></p>
                    </li>
                    <li>
                        <time dateTime="2027-01-23"><span>Jan</span>23</time>
                        <p>Community bug bash<small>11:00 AM · Online</small></p>
                    </li>
                    <li>
                        <time dateTime="2027-02-05"><span>Feb</span>05</time>
                        <p>Project demo night<small>6:00 PM · Meetup</small></p>
                    </li>
                    <li>
                        <time dateTime="2027-02-12"><span>Feb</span>12</time>
                        <p>Code review clinic<small>3:00 PM · Workshop</small></p>
                    </li>
                    <li>
                        <time dateTime="2027-02-20"><span>Feb</span>20</time>
                        <p>First pull request<small>10:30 AM · Online</small></p>
                    </li>
                    <li>
                        <time dateTime="2027-02-26"><span>Feb</span>26</time>
                        <p>Maintainer Q&amp;A<small>5:00 PM · Livestream</small></p>
                    </li>
                    <li>
                        <time dateTime="2027-03-06"><span>Mar</span>06</time>
                        <p>Docs sprint<small>11:00 AM · Meetup</small></p>
                    </li>
                    <li>
                        <time dateTime="2027-03-11"><span>Mar</span>11</time>
                        <p>Testing React apps<small>4:00 PM · Workshop</small></p>
                    </li>
                    <li>
                        <time dateTime="2027-03-19"><span>Mar</span>19</time>
                        <p>Hack night<small>6:30 PM · Online</small></p>
                    </li>
                </ul>
            </aside>
        </section>
    )
}

export default Dashboard;
