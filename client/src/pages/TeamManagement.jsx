import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiUserPlus, FiUsers, FiSearch, FiAlertCircle } from 'react-icons/fi';
import Button from '../components/common/Button.jsx';
import Select from '../components/common/Select.jsx';
import Modal from '../components/common/Modal.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Spinner from '../components/common/Spinner.jsx';
import TeamMemberCard from '../components/team/TeamMemberCard.jsx';
import AddMemberForm from '../components/projects/AddMemberForm.jsx';
import useDebounce from '../hooks/useDebounce.js';
import { useToast } from '../context/ToastContext.jsx';
import { getTeam } from '../services/teamApi.js';
import { getProjects, addMember } from '../services/projectApi.js';
import { getErrorMessage } from '../utils/errors.js';

export default function TeamManagement() {
  const toast = useToast();

  const [team, setTeam] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [projectFilter, setProjectFilter] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const [addOpen, setAddOpen] = useState(false);
  const [addProjectId, setAddProjectId] = useState('');

  const loadTeam = useCallback(async () => {
    try {
      const params = { search: debouncedSearch };
      if (projectFilter !== 'all') params.projectId = projectFilter;
      const { data } = await getTeam(params);
      setTeam(data.team);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [projectFilter, debouncedSearch]);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  // The project list fills the filter and the "Add person" pop-up
  useEffect(() => {
    getProjects()
      .then(({ data }) => setProjects(data.projects))
      .catch(() => {}); // the filter just stays empty; the team list shows its own error
  }, []);

  // Only owners and managers can add people
  const manageable = projects.filter((p) => p.myRole === 'owner' || p.myRole === 'manager');
  const selectedProject = manageable.find((p) => p._id === addProjectId) || manageable[0];

  const openAdd = () => {
    setAddProjectId(projectFilter !== 'all' && manageable.some((p) => p._id === projectFilter) ? projectFilter : '');
    setAddOpen(true);
  };

  const closeAdd = useCallback(() => setAddOpen(false), []);

  // AddMemberForm calls this. If it throws, the form shows the error.
  const handleAdd = async (values) => {
    const { data } = await addMember(selectedProject._id, values);
    toast.success(data.message);
    loadTeam();
  };

  const filtersActive = projectFilter !== 'all' || search.trim() !== '';

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex justify-center py-16 text-primary">
          <Spinner size={32} />
        </div>
      );
    }

    if (error) {
      return (
        <EmptyState
          icon={FiAlertCircle}
          title="Could not load your team"
          description={error}
          action={<Button onClick={loadTeam}>Try again</Button>}
        />
      );
    }

    if (team.length === 0 && filtersActive) {
      return (
        <EmptyState
          icon={FiSearch}
          title="No one matches"
          description="Try a different search or choose another project."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setProjectFilter('all');
                setSearch('');
              }}
            >
              Clear filters
            </Button>
          }
        />
      );
    }

    if (team.length === 0) {
      return (
        <EmptyState
          icon={FiUsers}
          title="No teammates yet"
          description="People appear here once they share a project with you. Add them from a project, or use the button above."
          action={
            <Link to="/projects">
              <Button variant="secondary">Go to projects</Button>
            </Link>
          }
        />
      );
    }

    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {team.map((person) => (
          <TeamMemberCard key={person.user._id} person={person} />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">
          {team.length === 1 ? '1 person' : `${team.length} people`} in your projects
        </p>
        <Button onClick={openAdd}>
          <FiUserPlus size={18} />
          Add person
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_16rem]">
        <div className="relative">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={17} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, User ID or email"
            aria-label="Search team"
            className="w-full rounded-xl border border-line bg-card py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
          />
        </div>
        <Select
          aria-label="Filter by project"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
        >
          <option value="all">All projects</option>
          {projects.map((project) => (
            <option key={project._id} value={project._id}>
              {project.projectName}
            </option>
          ))}
        </Select>
      </div>

      {renderContent()}

      <Modal open={addOpen} title="Add a person to a project" onClose={closeAdd}>
        {manageable.length === 0 ? (
          <div>
            <p className="text-sm text-muted">
              You can add people to projects where you are the owner or a manager. You do not have one yet.
            </p>
            <div className="mt-5 flex justify-end">
              <Link to="/projects">
                <Button>Create a project</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <Select
              id="add-project"
              label="Project"
              value={selectedProject._id}
              onChange={(e) => setAddProjectId(e.target.value)}
            >
              {manageable.map((project) => (
                <option key={project._id} value={project._id}>
                  {project.projectName}
                </option>
              ))}
            </Select>
            {/* key resets the form when another project is chosen */}
            <AddMemberForm
              key={selectedProject._id}
              canChooseRole={selectedProject.myRole === 'owner'}
              onAdd={handleAdd}
            />
            <div className="mt-5 flex justify-end">
              <Button variant="secondary" onClick={closeAdd}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
