import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from '../../utils/router';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Code2,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  Image as ImageIcon,
  Link2,
  Mail,
  ShieldCheck,
  User,
  XCircle,
} from 'lucide-react';
import {
  createAchievement,
  createCertificate,
  createEducation,
  createExperience,
  createSocialLink,
  deleteAchievement,
  deleteCertificate,
  deleteEducation,
  deleteExperience,
  deleteSocialLink,
  getAchievements,
  getCertificates,
  getContacts,
  getCurrentAdmin,
  getEducation,
  getExperience,
  getSocialLinks,
  updateAchievement,
  updateCertificate,
  updateEducation,
  updateExperience,
  updateSocialLink,
} from '../../api';
import ProfileTab from './tabs/ProfileTab';
import ProjectsTab from './tabs/ProjectsTab';
import SkillsTab from './tabs/SkillsTab';
import CollectionCrudTab from './tabs/CollectionCrudTab';
import MediaUploadsTab from './tabs/MediaUploadsTab';
import ContactInboxTab from './tabs/ContactInboxTab';
import ConfirmDialog from './ConfirmDialog';
import '../../styles/Admin.css';

const NAV_ITEMS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'projects', label: 'Projects', icon: FolderGit2 },
  { id: 'skills', label: 'Skills', icon: Code2 },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'certificates', label: 'Certificates', icon: ShieldCheck },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'social-links', label: 'Social Links', icon: Link2 },
  { id: 'media', label: 'Media Uploads', icon: ImageIcon },
  { id: 'contacts', label: 'Contact Inbox', icon: Mail },
];

const COLLECTION_CONFIGS = {
  experience: {
    title: 'Experience',
    singular: 'Experience',
    api: {
      list: getExperience,
      create: createExperience,
      update: updateExperience,
      remove: deleteExperience,
    },
    emptyItem: {
      company_name: '',
      position: '',
      employment_type: 'Full-Time',
      location: '',
      start_date: '',
      end_date: '',
      currently_working: false,
      description: '',
      company_logo: '',
      display_order: 0,
    },
    getRowTitle: (item) => item.position,
    getRowCode: (item) => item.company_name,
    getRowBadge: (item) => ({
      label: item.currently_working ? 'CURRENT' : item.employment_type,
      variant: item.currently_working ? 'primary' : 'secondary',
    }),
    uploadConfig: {
      label: 'Company Logo',
      folder: 'companies',
      field: 'company_logo',
    },
    fields: [
      { name: 'company_name', label: 'Company Name', col: 6, required: true },
      { name: 'position', label: 'Position', col: 6, required: true },
      { name: 'employment_type', label: 'Employment Type', col: 6, required: true },
      { name: 'location', label: 'Location', col: 6, required: true },
      { name: 'start_date', label: 'Start Date', type: 'date', col: 4, required: true, mono: true },
      { name: 'end_date', label: 'End Date', type: 'date', col: 4, mono: true },
      { name: 'display_order', label: 'Display Order', type: 'number', col: 4, mono: true },
      { name: 'currently_working', label: 'Currently Working Here', hint: 'Leave end date blank', type: 'boolean', col: 12 },
      { name: 'description', label: 'Description', type: 'textarea', col: 12, required: true },
      { name: 'company_logo', label: 'Company Logo URL', type: 'url', col: 12, mono: true },
    ],
  },
  education: {
    title: 'Education',
    singular: 'Education',
    api: {
      list: getEducation,
      create: createEducation,
      update: updateEducation,
      remove: deleteEducation,
    },
    emptyItem: {
      institution_name: '',
      degree: '',
      field_of_study: '',
      location: '',
      start_date: '',
      end_date: '',
      currently_studying: false,
      grade: '',
      description: '',
      institution_logo: '',
      display_order: 0,
    },
    getRowTitle: (item) => item.institution_name,
    getRowCode: (item) => `${item.degree} · ${item.field_of_study}`,
    getRowBadge: (item) => ({
      label: item.currently_studying ? 'ACTIVE' : item.grade || 'COMPLETED',
      variant: item.currently_studying ? 'primary' : 'secondary',
    }),
    uploadConfig: {
      label: 'Institution Logo',
      folder: 'education',
      field: 'institution_logo',
    },
    fields: [
      { name: 'institution_name', label: 'Institution Name', col: 12, required: true },
      { name: 'degree', label: 'Degree', col: 6, required: true },
      { name: 'field_of_study', label: 'Field of Study', col: 6, required: true },
      { name: 'location', label: 'Location', col: 6, required: true },
      { name: 'grade', label: 'Grade / GPA', col: 6 },
      { name: 'start_date', label: 'Start Date', type: 'date', col: 4, required: true, mono: true },
      { name: 'end_date', label: 'End Date', type: 'date', col: 4, mono: true },
      { name: 'display_order', label: 'Display Order', type: 'number', col: 4, mono: true },
      { name: 'currently_studying', label: 'Currently Studying', hint: 'Show as in progress', type: 'boolean', col: 12 },
      { name: 'description', label: 'Description', type: 'textarea', col: 12 },
      { name: 'institution_logo', label: 'Institution Logo URL', type: 'url', col: 12, mono: true },
    ],
  },
  certificates: {
    title: 'Certificates',
    singular: 'Certificate',
    api: {
      list: getCertificates,
      create: createCertificate,
      update: updateCertificate,
      remove: deleteCertificate,
    },
    emptyItem: {
      title: '',
      issuer: '',
      issue_date: '',
      expiry_date: '',
      credential_id: '',
      credential_url: '',
      image_url: '',
      featured: false,
      display_order: 0,
    },
    getRowTitle: (item) => item.title,
    getRowCode: (item) => item.issuer,
    getRowBadge: (item) => ({
      label: item.featured ? 'FEATURED' : 'CERT',
      variant: item.featured ? 'primary' : 'muted',
    }),
    uploadConfig: {
      label: 'Certificate Image',
      folder: 'certificates',
      field: 'image_url',
    },
    fields: [
      { name: 'title', label: 'Certificate Title', col: 7, required: true },
      { name: 'issuer', label: 'Issuer', col: 5, required: true },
      { name: 'issue_date', label: 'Issue Date', type: 'date', col: 4, required: true, mono: true },
      { name: 'expiry_date', label: 'Expiry Date', type: 'date', col: 4, mono: true },
      { name: 'display_order', label: 'Display Order', type: 'number', col: 4, mono: true },
      { name: 'credential_id', label: 'Credential ID', col: 6, mono: true },
      { name: 'featured', label: 'Featured Certificate', hint: 'Highlight on portfolio', type: 'boolean', col: 6 },
      { name: 'credential_url', label: 'Credential URL', type: 'url', col: 6 },
      { name: 'image_url', label: 'Image URL', type: 'url', col: 6, mono: true },
    ],
  },
  achievements: {
    title: 'Achievements',
    singular: 'Achievement',
    api: {
      list: getAchievements,
      create: createAchievement,
      update: updateAchievement,
      remove: deleteAchievement,
    },
    emptyItem: {
      title: '',
      description: '',
      issuer: '',
      achievement_date: '',
      image_url: '',
      featured: false,
      display_order: 0,
    },
    getRowTitle: (item) => item.title,
    getRowCode: (item) => item.issuer || 'ACHIEVEMENT',
    getRowBadge: (item) => ({
      label: item.featured ? 'FEATURED' : 'RECORD',
      variant: item.featured ? 'primary' : 'secondary',
    }),
    uploadConfig: {
      label: 'Achievement Image',
      folder: 'achievements',
      field: 'image_url',
    },
    fields: [
      { name: 'title', label: 'Title', col: 7, required: true },
      { name: 'issuer', label: 'Issuer / Organization', col: 5 },
      { name: 'achievement_date', label: 'Date', type: 'date', col: 4, mono: true },
      { name: 'display_order', label: 'Display Order', type: 'number', col: 4, mono: true },
      { name: 'featured', label: 'Featured', hint: 'Pin to achievements section', type: 'boolean', col: 4 },
      { name: 'description', label: 'Description', type: 'textarea', col: 12, required: true },
      { name: 'image_url', label: 'Image URL', type: 'url', col: 12, mono: true },
    ],
  },
  'social-links': {
    title: 'Social Links',
    singular: 'Social Link',
    api: {
      list: getSocialLinks,
      create: createSocialLink,
      update: updateSocialLink,
      remove: deleteSocialLink,
    },
    emptyItem: {
      platform: '',
      url: '',
      icon: '',
      username: '',
      featured: true,
      display_order: 0,
    },
    getRowTitle: (item) => item.platform,
    getRowCode: (item) => item.username || item.url,
    getRowBadge: (item) => ({
      label: item.featured ? 'FEATURED' : 'HIDDEN',
      variant: item.featured ? 'primary' : 'muted',
    }),
    fields: [
      { name: 'platform', label: 'Platform', col: 6, required: true, placeholder: 'GitHub' },
      { name: 'username', label: 'Username / Handle', col: 6, mono: true, placeholder: 'amankr45' },
      { name: 'url', label: 'Profile URL', type: 'url', col: 12, required: true },
      { name: 'icon', label: 'Icon Key', col: 4, mono: true },
      { name: 'display_order', label: 'Display Order', type: 'number', col: 4, mono: true },
      { name: 'featured', label: 'Featured Link', hint: 'Show in footer & hero', type: 'boolean', col: 4 },
    ],
  },
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('projects');
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [pendingNav, setPendingNav] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    // Verify session and preload unread contact count
    const init = async () => {
      try {
        await getCurrentAdmin();
        const res = await getContacts();
        const list = res.data || [];
        setUnreadCount(list.filter((c) => (c.status || 'unread') === 'unread').length);
      } catch {
        // 401 is handled globally by the API client
      }
    };
    init();
  }, []);

  const guardNavigation = useCallback(
    (action, dialogConfig = {}) => {
      if (!hasUnsavedChanges) {
        action();
        return;
      }
      setPendingNav({
        title: dialogConfig.title || 'Discard unsaved changes?',
        description:
          dialogConfig.description ||
          'You have unsaved edits in this editor. Leaving now will discard your changes.',
        confirmLabel: dialogConfig.confirmLabel || 'Discard & Leave',
        action,
      });
    },
    [hasUnsavedChanges]
  );

  const handleConfirmNav = () => {
    const action = pendingNav?.action;
    setPendingNav(null);
    setHasUnsavedChanges(false);
    action?.();
  };

  const handleTabSelect = (tabId) => {
    if (tabId === activeTab) return;
    guardNavigation(() => setActiveTab(tabId), {
      title: 'Discard unsaved changes?',
      description:
        'Switching sections will discard your unsaved edits on the current tab.',
      confirmLabel: 'Discard & Switch',
    });
  };

  const handleViewPortfolioClick = (event) => {
    if (
      !hasUnsavedChanges ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey
    ) {
      return;
    }
    event.preventDefault();
    guardNavigation(() => navigate('/'), {
      title: 'Leave Admin CMS with unsaved changes?',
      description:
        'Opening the live portfolio in this tab will discard your unsaved edits.',
      confirmLabel: 'Discard & Leave',
    });
  };

  const handleSignOut = () => {
    guardNavigation(
      () => {
        localStorage.removeItem('auth_token');
        navigate('/login', { replace: true });
      },
      {
        title: 'Sign out with unsaved changes?',
        description:
          'You have unsaved edits that will be lost if you sign out now.',
        confirmLabel: 'Discard & Sign Out',
      }
    );
  };

  const renderActiveTab = () => {
    if (activeTab === 'profile') {
      return <ProfileTab notify={notify} onDirtyChange={setHasUnsavedChanges} />;
    }
    if (activeTab === 'projects') {
      return <ProjectsTab notify={notify} onDirtyChange={setHasUnsavedChanges} />;
    }
    if (activeTab === 'skills') {
      return <SkillsTab notify={notify} onDirtyChange={setHasUnsavedChanges} />;
    }
    if (activeTab === 'media') {
      return <MediaUploadsTab notify={notify} />;
    }
    if (activeTab === 'contacts') {
      return (
        <ContactInboxTab
          notify={notify}
          onUnreadChange={(count) => setUnreadCount(count)}
        />
      );
    }
    const config = COLLECTION_CONFIGS[activeTab];
    if (config) {
      return (
        <CollectionCrudTab
          key={activeTab}
          config={config}
          notify={notify}
          onDirtyChange={setHasUnsavedChanges}
        />
      );
    }
    return null;
  };

  return (
    <div className="cms-shell">
      <header className="cms-topbar">
        <div className="cms-brand-row">
          <span className="cms-brand-dot" />
          <span className="cms-brand-title">AMAN.DEV CMS</span>
        </div>

        <div className="cms-topbar-actions">
          <Link
            to="/"
            className="cms-topbar-link"
            onClick={handleViewPortfolioClick}
          >
            <span>View Live Portfolio</span>
            <ExternalLink size={14} />
          </Link>
          <div className="cms-topbar-divider" />
          <button
            type="button"
            className="cms-signout-btn"
            onClick={handleSignOut}
          >
            Sign Out
          </button>
        </div>
      </header>

      <div className="cms-workspace">
        <aside className="cms-sidebar">
          <div className="cms-sidebar-top">
            <div className="cms-workspace-badge">
              <div className="cms-avatar-monogram">AK</div>
              <div className="cms-workspace-info">
                <div className="cms-workspace-name">AMAN.DEV</div>
                <div className="cms-workspace-role">Admin Workspace</div>
              </div>
            </div>

            <nav aria-label="CMS Collections">
              <div className="cms-nav-label">Collections</div>
              <div className="cms-nav-list">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={isActive ? 'page' : undefined}
                      className={`cms-nav-item ${isActive ? 'active' : ''}`}
                      onClick={() => handleTabSelect(item.id)}
                    >
                      <span className="cms-nav-item-left">
                        <Icon size={17} />
                        <span>{item.label}</span>
                      </span>
                      {item.id === 'contacts' && unreadCount > 0 && (
                        <span className="cms-nav-badge">{unreadCount}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </nav>
          </div>

          <div className="cms-sidebar-footer">
            <span>ROUTE</span>
            <span className="cms-sidebar-route">/admin</span>
          </div>
        </aside>

        {renderActiveTab()}
      </div>

      <ConfirmDialog
        open={Boolean(pendingNav)}
        variant="warning"
        title={pendingNav?.title}
        description={pendingNav?.description}
        confirmLabel={pendingNav?.confirmLabel}
        cancelLabel="Stay Here"
        onConfirm={handleConfirmNav}
        onCancel={() => setPendingNav(null)}
      />

      {toast && (
        <div className={`cms-toast ${toast.type}`} role="status">
          {toast.type === 'error' ? (
            <XCircle size={16} />
          ) : (
            <CheckCircle2 size={16} color="#4ade80" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
