import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiEdit2, FiTrash2, FiCalendar, FiAlertCircle } from 'react-icons/fi';
import Button from '../components/common/Button.jsx';
import Badge from '../components/common/Badge.jsx';
import Modal from '../components/common/Modal.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ProgressBar from '../components/common/ProgressBar.jsx';
import Spinner from '../components/common/Spinner.jsx';
import ProjectForm from '../components/projects/ProjectForm.jsx';
import MemberList from '../components/projects/MemberList.jsx';
import AddMemberForm from '../components/projects/AddMemberForm.jsx';
import ProjectTaskList from '../components/projects/ProjectTaskList.jsx';
import { roleLabel, roleTone } from '../components/projects/ProjectCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  getProject,
  getProjectTasks,
  updateProject,
  deleteProject,
  addMember,
  changeMemberRole,
  removeMember,
} from '../services/projectApi.js';
import { formatDueDate, getDeadlineInfo, todayString } from '../utils/dates.js';
import { getErrorMessage } from '../utils/errors.js';

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [removing, setRemoving] = useState(null); // the member waiting for confirmation
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [projectRes, tasksRes] = await Promise.all([getProject(id), getProjectTasks(id)]);
      setProject(projectRes.data.project);
      setTasks(tasksRes.data.tasks);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const closeEdit = useCallback(() => setEditOpen(false), []);

  // ----- Actions -----
  const handleUpdate = async (values) => {
    await updateProject(id, values);
    toast.success('Project updated.');
    setEditOpen(false);
    load();
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await deleteProject(id);
      toast.success('Project deleted.');
      navigate('/projects');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBusy(false);
    }
  };

  // AddMemberForm calls this. If it throws, the form shows the error.
  const handleAdd = async (values) => {
    const { data } = await addMember(id, values);
    toast.success(data.message);
    load();
  };

  const handleChangeRole = async (member, role) => {
    try {
      await changeMemberRole(id, member.user._id, role);
      toast.success(`${member.user.username} is now a ${role}.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
    load(); // reload so the drop-down always shows the real role
  };

  const handleRemove = async () => {
    const leaving = removing.user._id === user._id;
    setBusy(true);
    try {
      const { data } = await removeMember(id, removing.user._id);
      toast.success(data.message);
      setRemoving(null);
      if (leaving) {
        navigate('/projects');
        return;
      }
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // ----- Screen -----
  if (loading) {
    return (
      <div className="flex justify-center py-20 text-primary">
        <Spinner size={36} />
      </div>
    );
  }

  if (error || !project) {
    return (
      <EmptyState
        icon={FiAlertCircle}
        title="Could not open this project"
        description={error || 'Project not found'}
        action={
          <Link to="/projects">
            <Button>Back to projects</Button>
          </Link>
        }
      />
    );
  }

  const myRole = project.myRole;
  const isOwner = myRole === 'owner';
  const canEdit = myRole === 'owner' || myRole === 'manager';
  const deadline = getDeadlineInfo(project, todayString());
  const { stats } = project;
  const leaving = removing && removing.user._id === user._id;

  return (
    <div className="space-y-5">
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <FiArrowLeft size={16} />
        All projects
      </Link>

      {/* Header */}
      <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="break-words text-2xl font-extrabold text-ink">{project.projectName}</h2>
            {project.description && (
              <p className="mt-1 max-w-2xl whitespace-pre-line break-words text-muted">{project.description}</p>
            )}
          </div>
          <div className="flex gap-2">
            {canEdit && (
              <Button variant="secondary" onClick={() => setEditOpen(true)}>
                <FiEdit2 size={16} />
                Edit
              </Button>
            )}
            {isOwner && (
              <Button variant="secondary" onClick={() => setDeleteOpen(true)} className="hover:!border-danger hover:!text-danger">
                <FiTrash2 size={16} />
                Delete
              </Button>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge tone={roleTone[myRole]}>Your role: {roleLabel[myRole]}</Badge>
          <Badge icon={FiCalendar}>
            {formatDueDate(project.startDate)} to {formatDueDate(project.endDate)}
          </Badge>
          <Badge tone={deadline.tone}>{deadline.text}</Badge>
        </div>
      </section>

      {/* Progress */}
      <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h3 className="text-base font-bold text-ink">Progress</h3>
          <p className="text-2xl font-extrabold text-ink">{stats.progress}%</p>
        </div>
        <div className="mt-3">
          <ProgressBar value={stats.progress} label="Project progress" />
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
          {[
            ['To Do', stats.todo],
            ['In Progress', stats.inProgress],
            ['Completed', stats.completed],
          ].map(([label, count]) => (
            <div key={label} className="rounded-xl bg-page px-2 py-3">
              <dd className="text-xl font-extrabold text-ink">{count}</dd>
              <dt className="text-sm text-muted">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* Members */}
      <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
        <h3 className="text-base font-bold text-ink">People ({project.members.length})</h3>
        <MemberList
          members={project.members}
          myRole={myRole}
          currentUserId={user._id}
          onChangeRole={handleChangeRole}
          onRemove={setRemoving}
        />
        {canEdit && <AddMemberForm canChooseRole={isOwner} onAdd={handleAdd} />}
      </section>

      {/* Tasks (read only here) */}
      <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
        <h3 className="mb-1 text-base font-bold text-ink">Tasks ({tasks.length})</h3>
        <ProjectTaskList tasks={tasks} />
      </section>

      {/* Edit pop-up */}
      <Modal open={editOpen} title="Edit project" onClose={closeEdit}>
        <ProjectForm project={project} onSubmit={handleUpdate} onCancel={closeEdit} />
      </Modal>

      {/* Delete project */}
      <ConfirmDialog
        open={deleteOpen}
        title="Delete this project?"
        message={`"${project.projectName}" and all of its tasks will be deleted. This cannot be undone.`}
        confirmLabel="Delete project"
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      {/* Remove a person, or leave */}
      <ConfirmDialog
        open={Boolean(removing)}
        title={leaving ? 'Leave this project?' : removing ? `Remove ${removing.user.username}?` : ''}
        message={
          leaving
            ? `You will lose access to "${project.projectName}". Tasks assigned to you become unassigned.`
            : removing
              ? `${removing.user.username} will lose access to this project. Their tasks here become unassigned.`
              : ''
        }
        confirmLabel={leaving ? 'Leave project' : 'Remove'}
        loading={busy}
        onConfirm={handleRemove}
        onCancel={() => setRemoving(null)}
      />
    </div>
  );
}
