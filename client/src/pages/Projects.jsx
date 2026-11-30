import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiPlus, FiFolder, FiAlertCircle } from 'react-icons/fi';
import Button from '../components/common/Button.jsx';
import Modal from '../components/common/Modal.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Spinner from '../components/common/Spinner.jsx';
import ProjectCard from '../components/projects/ProjectCard.jsx';
import ProjectForm from '../components/projects/ProjectForm.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getProjects, createProject } from '../services/projectApi.js';
import { todayString } from '../utils/dates.js';
import { getErrorMessage } from '../utils/errors.js';

export default function Projects() {
  const toast = useToast();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);

  const loadProjects = useCallback(async () => {
    try {
      const { data } = await getProjects();
      setProjects(data.projects);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const closeForm = useCallback(() => setFormOpen(false), []);

  // ProjectForm calls this. If it throws, the form shows the error.
  const handleCreate = async (values) => {
    const { data } = await createProject(values);
    toast.success('Project created.');
    setFormOpen(false);
    navigate(`/projects/${data.project._id}`); // open the new project so people can be added
  };

  const newProjectButton = (
    <Button onClick={() => setFormOpen(true)}>
      <FiPlus size={18} />
      New project
    </Button>
  );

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
          title="Could not load your projects"
          description={error}
          action={<Button onClick={loadProjects}>Try again</Button>}
        />
      );
    }

    if (projects.length === 0) {
      return (
        <EmptyState
          icon={FiFolder}
          title="No projects yet"
          description="Create a project, then add the teammates who will work on it."
          action={newProjectButton}
        />
      );
    }

    const today = todayString();
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {projects.map((project) => (
          <ProjectCard key={project._id} project={project} today={today} />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">
          {projects.length === 1 ? '1 project' : `${projects.length} projects`}
        </p>
        {projects.length > 0 && newProjectButton}
      </div>

      {renderContent()}

      <Modal open={formOpen} title="New project" onClose={closeForm}>
        <ProjectForm onSubmit={handleCreate} onCancel={closeForm} />
      </Modal>
    </div>
  );
}
