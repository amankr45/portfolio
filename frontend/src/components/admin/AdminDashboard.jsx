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
  X,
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
import {
  EMPLOYMENT_TYPE_PRESETS,
  SOCIAL_ICON_PRESETS,
} from '../../utils/adminFormValidation';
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
      { name: 'company_name', label: 'Company Name', col: 6, required: true, maxLength: 200, hint: 'Required (up to 200 characters)' },
      { name: 'position', label: 'Position', col: 6, required: true, maxLength: 200, hint: 'Required (up to 200 characters)' },
      {
        name: 'employment_type',
        label: 'Employment Type',
        type: 'select',
        options: EMPLOYMENT_TYPE_PRESETS,
        allowCustom: true,
        col: 6,
        required: true,
        maxLength: 100,
        hint: 'Choose a standard role type or enter a custom one',
      },
      { name: 'location', label: 'Location', col: 6, required: true, maxLength: 200 },
      { name: 'start_date', label: 'Start Date', type: 'date', col: 4, required: true, mono: true },
      {
        name: 'end_date',
        label: 'End Date',
        type: 'date',
        col: 4,
        mono: true,
        disabledWhen: 'currently_working',
        disabledHint: 'Cleared while currently working here',
      },
      { name: 'display_order', label: 'Display Order', type: 'number', col: 4, mono: true, hint: '0 or higher' },
      {
        name: 'currently_working',
        label: 'Currently Working Here',
        hint: 'Clears and disables End Date',
        type: 'boolean',
        clearsField: 'end_date',
        col: 12,
      },
      { name: 'description', label: 'Description', type: 'textarea', col: 12, required: true, maxLength: 3000, hint: 'Required (up to 3000 characters)' },
      { name: 'company_logo', label: 'Company Logo URL', type: 'url', col: 12, mono: true, hint: 'Optional http(s):// image URL' },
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
      { name: 'institution_name', label: 'Institution Name', col: 12, required: true, maxLength: 200, hint: 'Required (up to 200 characters)' },
      { name: 'degree', label: 'Degree', col: 6, required: true, maxLength: 200 },
      { name: 'field_of_study', label: 'Field of Study', col: 6, required: true, maxLength: 200 },
      { name: 'location', label: 'Location', col: 6, required: true, maxLength: 200 },
      { name: 'grade', label: 'Grade / GPA', col: 6, maxLength: 100 },
      { name: 'start_date', label: 'Start Date', type: 'date', col: 4, required: true, mono: true },
      {
        name: 'end_date',
        label: 'End Date',
        type: 'date',
        col: 4,
        mono: true,
        disabledWhen: 'currently_studying',
        disabledHint: 'Cleared while currently studying',
      },
      { name: 'display_order', label: 'Display Order', type: 'number', col: 4, mono: true, hint: '0 or higher' },
      {
        name: 'currently_studying',
        label: 'Currently Studying',
        hint: 'Clears and disables End Date',
        type: 'boolean',
        clearsField: 'end_date',
        col: 12,
      },
      { name: 'description', label: 'Description', type: 'textarea', col: 12, maxLength: 3000, hint: 'Optional (up to 3000 characters)' },
      { name: 'institution_logo', label: 'Institution Logo URL', type: 'url', col: 12, mono: true, hint: 'Optional http(s):// image URL' },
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
      { name: 'title', label: 'Certificate Title', col: 7, required: true, maxLength: 200, hint: 'Required (up to 200 characters)' },
      { name: 'issuer', label: 'Issuer', col: 5, required: true, maxLength: 200 },
      { name: 'issue_date', label: 'Issue Date', type: 'date', col: 4, required: true, mono: true },
      { name: 'expiry_date', label: 'Expiry Date', type: 'date', col: 4, mono: true },
      { name: 'display_order', label: 'Display Order', type: 'number', col: 4, mono: true, hint: '0 or higher' },
      { name: 'credential_id', label: 'Credential ID', col: 6, mono: true, maxLength: 200 },
      { name: 'featured', label: 'Featured Certificate', hint: 'Highlight on portfolio', type: 'boolean', col: 6 },
      { name: 'credential_url', label: 'Credential URL', type: 'url', col: 6, hint: 'Optional http(s):// verification URL' },
      { name: 'image_url', label: 'Image URL', type: 'url', col: 6, mono: true, hint: 'Optional http(s):// image URL' },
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
      { name: 'title', label: 'Title', col: 7, required: true, maxLength: 200, hint: 'Required (up to 200 characters)' },
      { name: 'issuer', label: 'Issuer / Organization', col: 5, maxLength: 200 },
      { name: 'achievement_date', label: 'Date', type: 'date', col: 4, mono: true },
      { name: 'display_order', label: 'Display Order', type: 'number', col: 4, mono: true, hint: '0 or higher' },
      { name: 'featured', label: 'Featured', hint: 'Pin to achievements section', type: 'boolean', col: 4 },
      { name: 'description', label: 'Description', type: 'textarea', col: 12, required: true, maxLength: 3000, hint: 'Required (up to 3000 characters)' },
      { name: 'image_url', label: 'Image URL', type: 'url', col: 12, mono: true, hint: 'Optional http(s):// image URL' },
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
      { name: 'platform', label: 'Platform', col: 6, required: true, maxLength: 100, placeholder: 'GitHub', hint: 'Required (up to 100 characters)' },
      { name: 'username', label: 'Username / Handle', col: 6, mono: true, maxLength: 150, placeholder: 'amankr45' },
      { name: 'url', label: 'Profile URL', type: 'url', col: 12, required: true, hint: 'Full http(s):// profile URL' },
      {
        name: 'icon',
        label: 'Icon Key',
        type: 'icon',
        options: SOCIAL_ICON_PRESETS,
        allowCustom: true,
        col: 6,
        maxLength: 255,
        hint: 'Pick a curated icon or enter a custom key',
      },
      { name: 'display_order', label: 'Display Order', type: 'number', col: 3, mono: true, hint: '0 or higher' },
      { name: 'featured', label: 'Featured Link', hint: 'Show in footer & hero', type: 'boolean', col: 3 },
    ],
  },
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('projects');
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast || toast.type === 'error') return undefined;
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

  const handleSignOut = () => {
    localStorage.removeItem('auth_token');
    navigate('/login', { replace: true });
  };

  const renderActiveTab = () => {
    if (activeTab === 'profile') {
      return <ProfileTab notify={notify} />;
    }
    if (activeTab === 'projects') {
      return <ProjectsTab notify={notify} />;
    }
    if (activeTab === 'skills') {
      return <SkillsTab notify={notify} />;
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
      return <CollectionCrudTab key={activeTab} config={config} notify={notify} />;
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
          <Link to="/" className="cms-topbar-link">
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
                      onClick={() => setActiveTab(item.id)}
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
            <span>WORKSPACE</span>
            <span className="cms-sidebar-route">Admin CMS</span>
          </div>
        </aside>

        {renderActiveTab()}
      </div>

      {toast && (
        <div
          className={`cms-toast ${toast.type}`}
          role={toast.type === 'error' ? 'alert' : 'status'}
        >
          {toast.type === 'error' ? (
            <XCircle size={16} />
          ) : (
            <CheckCircle2 size={16} color="#4ade80" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            className="cms-toast-close"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
