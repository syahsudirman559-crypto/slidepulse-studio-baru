import {useCallback, useEffect, useMemo, useState} from 'react';
import {SplashScreen} from './components/SplashScreen';
import {TopHeader} from './components/TopHeader';
import {BottomNav} from './components/BottomNav';
import {HomeTab} from './components/HomeTab';
import {StudioTab} from './components/StudioTab';
import {PublishHubTab} from './components/PublishHubTab';
import {LiveTab} from './components/LiveTab';
import {BrandTab} from './components/BrandTab';
import {WalletTab} from './components/WalletTab';
import {ProfileSheet} from './components/ProfileSheet';
import {NotificationsSheet} from './components/NotificationsSheet';
import {OfflineBanner} from './components/OfflineBanner';
import {ProjectFormModal, type ProjectFormValues} from './components/ProjectFormModal';
import {useLocalStorage} from './hooks/useLocalStorage';
import {
  deleteMediaBlob,
  deleteProjectFromDb,
  getMeta,
  loadProjectsFromDb,
  saveAllProjectsToDb,
  saveProjectToDb,
  setMeta,
  slideAudioMediaKey,
  videoMediaKey,
} from './utils/indexedDb';
import {mergeGlobalPlatforms} from './utils/socialPlatforms';
import {
  INITIAL_ACCOUNTS,
  INITIAL_ADS,
  INITIAL_CAMPAIGNS,
  INITIAL_COLLABORATIONS,
  INITIAL_COMMERCE_PLATFORMS,
  INITIAL_LIVE_CHAT,
  INITIAL_NOTIFICATIONS,
  INITIAL_PLATFORMS,
  INITIAL_PROFILE,
  INITIAL_PROJECTS,
  INITIAL_RATE_CARD,
  INITIAL_TRANSACTIONS,
  formatRupiah,
  maskAccountNumber,
  type AppNotification,
  type BankAccount,
  type CampaignItem,
  type Collaboration,
  type CommercePlatform,
  type CreatorProfile,
  type LiveChatMessage,
  type MainTab,
  type PublishRecord,
  type RateCardItem,
  type SocialPlatform,
  type VideoProject,
  type WalletTransaction,
} from './types/studio';

function todayLabel() {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [isLive, setIsLive] = useState(false);

  // Project modal & AI trigger state
  const [projectFormState, setProjectFormState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    target: VideoProject | null;
  }>({open: false, mode: 'create', target: null});
  const [autoOpenAiToken, setAutoOpenAiToken] = useState(0);

  const [profile, setProfile] = useLocalStorage<CreatorProfile>(
    'slidepulse_profile_v2',
    INITIAL_PROFILE,
  );

  // Projects persisted permanently in IndexedDB (migrated from localStorage automatically)
  const [projects, setProjects] = useState<VideoProject[]>(INITIAL_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string>(INITIAL_PROJECTS[0].id);

  useEffect(() => {
    let cancelled = false;
    const initProjects = async () => {
      try {
        let rows = await loadProjectsFromDb();
        let savedActiveId = await getMeta<string>('activeProjectId');

        if (rows.length === 0) {
          // Migrate legacy localStorage projects so nothing from earlier versions is lost
          try {
            const legacyRaw = window.localStorage.getItem('slidepulse_projects_v2');
            const legacyActive = window.localStorage.getItem('slidepulse_active_proj_v2');
            if (legacyRaw) {
              const parsed = JSON.parse(legacyRaw) as VideoProject[];
              if (Array.isArray(parsed) && parsed.length > 0) {
                rows = parsed;
              }
            }
            if (legacyActive && !savedActiveId) {
              savedActiveId = JSON.parse(legacyActive) as string;
            }
          } catch {
            // Gunakan data awal jika JSON lama tidak terbaca
          }

          if (rows.length === 0) {
            rows = INITIAL_PROJECTS;
          }
          await saveAllProjectsToDb(rows);
        }

        if (cancelled) return;
        const sorted = [...rows].sort((a, b) =>
          (b.createdAt ?? '').localeCompare(a.createdAt ?? ''),
        );
        setProjects(sorted);
        const validActive =
          savedActiveId && sorted.some((p) => p.id === savedActiveId)
            ? savedActiveId
            : sorted[0].id;
        setActiveProjectId(validActive);
      } catch {
        // Fallback aman ke state awal di memori
      }
    };
    void initProjects();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectProjectId = useCallback((id: string) => {
    setActiveProjectId(id);
    void setMeta('activeProjectId', id);
  }, []);

  const [platforms, setPlatforms] = useLocalStorage<SocialPlatform[]>(
    'slidepulse_platforms_v1',
    INITIAL_PLATFORMS,
  );

  // Merge newly added worldwide platforms while keeping existing user handles & connections
  useEffect(() => {
    setPlatforms((prev) => {
      const merged = mergeGlobalPlatforms(prev, INITIAL_PLATFORMS);
      if (
        merged.length === prev.length &&
        merged.every((m, idx) => m.uploadUrl === prev[idx]?.uploadUrl && m.region === prev[idx]?.region && m.supportsLive === prev[idx]?.supportsLive)
      ) {
        return prev;
      }
      return merged;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [publishHistory, setPublishHistory] = useLocalStorage<PublishRecord[]>(
    'slidepulse_publish_hist_v1',
    [],
  );
  const [collaborations, setCollaborations] = useLocalStorage<Collaboration[]>(
    'slidepulse_collabs_v2',
    INITIAL_COLLABORATIONS,
  );
  const [commercePlatforms, setCommercePlatforms] = useLocalStorage<CommercePlatform[]>(
    'slidepulse_commerce_v1',
    INITIAL_COMMERCE_PLATFORMS,
  );
  const [rateCard, setRateCard] = useLocalStorage<RateCardItem[]>(
    'slidepulse_ratecard_v2',
    INITIAL_RATE_CARD,
  );
  const [transactions, setTransactions] = useLocalStorage<WalletTransaction[]>(
    'slidepulse_tx_v2',
    INITIAL_TRANSACTIONS,
  );
  const [accounts, setAccounts] = useLocalStorage<BankAccount[]>(
    'slidepulse_accounts_v2',
    INITIAL_ACCOUNTS,
  );
  const [notifications, setNotifications] = useLocalStorage<AppNotification[]>(
    'slidepulse_notifs_v2',
    INITIAL_NOTIFICATIONS,
  );
  const [liveMessages, setLiveMessages] = useState<LiveChatMessage[]>(INITIAL_LIVE_CHAT);

  const balance = useMemo(() => {
    return transactions.reduce((acc, tx) => {
      return tx.type === 'masuk' ? acc + tx.amount : acc - tx.amount;
    }, 0);
  }, [transactions]);

  const pendingBalance = useMemo(() => {
    return collaborations
      .filter((c) => c.status !== 'Selesai')
      .reduce((acc, c) => acc + c.fee, 0);
  }, [collaborations]);

  const connectedPlatformCount = useMemo(
    () => platforms.filter((p) => p.connected).length,
    [platforms],
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const pushNotification = useCallback(
    (title: string, body: string, targetTab?: MainTab) => {
      setNotifications((prev) => [
        {
          id: `ntf-${Date.now()}`,
          title,
          body,
          time: 'Baru saja',
          read: false,
          targetTab,
        },
        ...prev,
      ]);
    },
    [setNotifications],
  );

  const handleUpdateProject = useCallback((updated: VideoProject) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    void saveProjectToDb(updated).catch(() => undefined);
  }, []);

  const handleExplicitSaveProject = useCallback(async (updated: VideoProject) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    await saveProjectToDb(updated);
  }, []);

  const handleOpenCreateProject = useCallback(() => {
    setProjectFormState({open: true, mode: 'create', target: null});
  }, []);

  const handleOpenEditProject = useCallback((target: VideoProject) => {
    setProjectFormState({open: true, mode: 'edit', target});
  }, []);

  const handleSubmitProjectForm = useCallback(
    (values: ProjectFormValues) => {
      if (projectFormState.mode === 'edit' && projectFormState.target) {
        const updated: VideoProject = {
          ...projectFormState.target,
          title: values.title,
          category: values.category,
          ratio: values.ratio,
          theme: values.theme,
          description: values.description || undefined,
          updatedAt: 'Diperbarui · Baru saja',
        };
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        void saveProjectToDb(updated).catch(() => undefined);
        pushNotification(
          'Info proyek diperbarui',
          `"${updated.title}" berhasil disimpan ke perangkat.`,
          'studio',
        );
      } else {
        const newId = `proj-${Date.now()}`;
        const newProj: VideoProject = {
          id: newId,
          title: values.title,
          category: values.category,
          ratio: values.ratio,
          theme: values.theme,
          description: values.description || undefined,
          createdAt: new Date().toISOString(),
          updatedAt: 'Tersimpan · Baru saja',
          slides: [
            {
              id: `s-${Date.now()}`,
              label: 'Slide 1',
              title: 'Hook Menarik di 3 Detik Pertama',
              bullets: [
                'Sebutkan masalah utama penonton',
                'Tawarkan langkah solusi cepat',
                'Ajak simpan atau bagikan video',
              ],
              narration:
                'Mulai video dengan kalimat pembuka yang langsung menjawab kebutuhan penonton.',
            },
          ],
        };
        setProjects((prev) => [newProj, ...prev]);
        void saveProjectToDb(newProj).catch(() => undefined);
        setActiveProjectId(newId);
        void setMeta('activeProjectId', newId);
        setActiveTab('studio');
        pushNotification(
          'Proyek baru dibuat',
          `"${newProj.title}" siap diedit di Studio.`,
          'studio',
        );
        if (values.openAiAfterCreate) {
          setAutoOpenAiToken((n) => n + 1);
        }
      }
      setProjectFormState({open: false, mode: 'create', target: null});
    },
    [projectFormState, pushNotification],
  );

  const handleDeleteProject = useCallback(
    (id: string) => {
      setProjects((prev) => {
        if (prev.length <= 1) return prev;
        const target = prev.find((p) => p.id === id);
        const next = prev.filter((p) => p.id !== id);
        if (activeProjectId === id) {
          setActiveProjectId(next[0].id);
          void setMeta('activeProjectId', next[0].id);
        }
        if (target) {
          for (const s of target.slides) {
            void deleteMediaBlob(slideAudioMediaKey(id, s.id)).catch(() => undefined);
          }
          pushNotification(
            'Proyek dihapus',
            `"${target.title}" telah dihapus dari penyimpanan perangkat.`,
            'studio',
          );
        }
        return next;
      });
      void deleteProjectFromDb(id).catch(() => undefined);
      void deleteMediaBlob(videoMediaKey(id)).catch(() => undefined);
    },
    [activeProjectId, pushNotification],
  );

  const handleOpenProject = useCallback((projectId: string) => {
    setActiveProjectId(projectId);
    void setMeta('activeProjectId', projectId);
    setActiveTab('studio');
  }, []);

  // Multi-platform handlers
  const handleTogglePlatform = useCallback(
    (id: string) => {
      setPlatforms((prev) =>
        prev.map((p) => (p.id === id ? {...p, connected: !p.connected} : p)),
      );
    },
    [setPlatforms],
  );

  const handleUpdatePlatformHandle = useCallback(
    (id: string, handle: string, profileUrl?: string) => {
      setPlatforms((prev) =>
        prev.map((p) => (p.id === id ? {...p, handle, profileUrl} : p)),
      );
    },
    [setPlatforms],
  );

  const handleToggleLivePlatform = useCallback(
    (id: string) => {
      setPlatforms((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          const current = p.liveEnabled ?? p.connected;
          return {...p, liveEnabled: !current};
        }),
      );
    },
    [setPlatforms],
  );

  const handleAddCustomPlatform = useCallback(
    (platform: SocialPlatform) => {
      setPlatforms((prev) => [platform, ...prev]);
      pushNotification(
        'Platform baru ditambahkan',
        `${platform.name} siap digunakan untuk distribusi & live.`,
        'publish',
      );
    },
    [pushNotification, setPlatforms],
  );

  const handleRemoveCustomPlatform = useCallback(
    (id: string) => {
      setPlatforms((prev) => prev.filter((p) => p.id !== id));
    },
    [setPlatforms],
  );

  const handleConnectAllPlatforms = useCallback(() => {
    setPlatforms((prev) => prev.map((p) => ({...p, connected: true})));
  }, [setPlatforms]);

  const handleDisconnectAllPlatforms = useCallback(() => {
    setPlatforms((prev) => prev.map((p) => ({...p, connected: false, status: 'siap'})));
  }, [setPlatforms]);

  const handleRunPublish = useCallback(
    (record: PublishRecord, updatedPlatforms: SocialPlatform[]) => {
      setPlatforms(updatedPlatforms);
      setPublishHistory((prev) => [record, ...prev]);
      pushNotification(
        `Paket distribusi siap (${record.platformCount} platform)`,
        `"${record.projectTitle}" dicatat & caption siap dibagikan ke akun resmi Anda.`,
        'publish',
      );
    },
    [pushNotification, setPlatforms, setPublishHistory],
  );

  const handleAddChatMessage = useCallback((msg: LiveChatMessage) => {
    setLiveMessages((prev) => [...prev.slice(-40), msg]);
  }, []);

  const handleReceiveGift = useCallback(
    (giftName: string, amount: number) => {
      setLiveMessages((prev) => [
        ...prev.slice(-40),
        {
          id: `gift-${Date.now()}`,
          sender: 'Penonton Live',
          text: `Mengirim gift ${giftName} (${formatRupiah(amount)})`,
          isGift: true,
          timestamp: 'Baru saja',
        },
      ]);
      setTransactions((prev) => [
        {
          id: `tx-gift-${Date.now()}`,
          type: 'masuk',
          title: `Gift Live: ${giftName}`,
          source: 'Live Studio',
          amount,
          date: todayLabel(),
          status: 'Berhasil',
        },
        ...prev,
      ]);
      pushNotification(
        'Gift masuk ke Dompet PJP',
        `${giftName} senilai ${formatRupiah(amount)} telah ditambahkan ke saldo.`,
        'wallet',
      );
    },
    [pushNotification, setTransactions],
  );

  const handleApplyCampaign = useCallback(
    (cmp: CampaignItem, pitch: string) => {
      setCollaborations((prev) => [
        {
          id: `col-${Date.now()}`,
          campaignId: cmp.id,
          brand: cmp.brand,
          title: cmp.title,
          fee: cmp.fee,
          status: 'Berjalan',
          submittedAt: todayLabel(),
          pitch,
        },
        ...prev,
      ]);
      pushNotification(
        'Proposal campaign terkirim',
        `Pengajuan ke ${cmp.brand} aktif (${formatRupiah(cmp.fee)}).`,
        'brand',
      );
    },
    [pushNotification, setCollaborations],
  );

  const handleCompleteCollaboration = useCallback(
    (collabId: string) => {
      const target = collaborations.find((c) => c.id === collabId);
      if (!target || target.status === 'Selesai') return;

      setCollaborations((prev) =>
        prev.map((c) => (c.id === collabId ? {...c, status: 'Selesai'} : c)),
      );
      setTransactions((prev) => [
        {
          id: `tx-col-${Date.now()}`,
          type: 'masuk',
          title: `Honor Campaign: ${target.title}`,
          source: target.brand,
          amount: target.fee,
          date: todayLabel(),
          status: 'Berhasil',
        },
        ...prev,
      ]);
      pushNotification(
        'Honor campaign dicairkan',
        `${formatRupiah(target.fee)} dari ${target.brand} masuk ke Dompet PJP.`,
        'wallet',
      );
    },
    [collaborations, pushNotification, setCollaborations, setTransactions],
  );

  const handleAddRateCard = useCallback(
    (item: RateCardItem) => {
      setRateCard((prev) => [...prev, item]);
    },
    [setRateCard],
  );

  const handleDeleteRateCard = useCallback(
    (id: string) => {
      setRateCard((prev) => prev.filter((item) => item.id !== id));
    },
    [setRateCard],
  );

  // Global commerce & affiliate handlers
  const handleToggleCommerce = useCallback(
    (id: string) => {
      setCommercePlatforms((prev) =>
        prev.map((p) => (p.id === id ? {...p, connected: !p.connected} : p)),
      );
    },
    [setCommercePlatforms],
  );

  const handleUpdateCommerceAccount = useCallback(
    (id: string, accountId: string, referralUrl?: string) => {
      setCommercePlatforms((prev) =>
        prev.map((p) =>
          p.id === id ? {...p, accountId, referralUrl} : p,
        ),
      );
    },
    [setCommercePlatforms],
  );

  const handleAddCustomCommerce = useCallback(
    (platform: CommercePlatform) => {
      setCommercePlatforms((prev) => [platform, ...prev]);
      pushNotification(
        'Platform commerce ditambahkan',
        `${platform.name} siap dihubungkan ke kolom Brand.`,
        'brand',
      );
    },
    [pushNotification, setCommercePlatforms],
  );

  const handleRemoveCustomCommerce = useCallback(
    (id: string) => {
      setCommercePlatforms((prev) => prev.filter((p) => p.id !== id));
    },
    [setCommercePlatforms],
  );

  const handleWithdraw = useCallback(
    (amount: number, account: BankAccount) => {
      setTransactions((prev) => [
        {
          id: `tx-wd-${Date.now()}`,
          type: 'keluar',
          title: `Penarikan ke ${account.bankName}`,
          source: maskAccountNumber(account.accountNumber),
          amount,
          date: todayLabel(),
          status: 'Diproses',
        },
        ...prev,
      ]);
      pushNotification(
        'Penarikan dana diproses',
        `${formatRupiah(amount)} menuju ${account.bankName} (${maskAccountNumber(account.accountNumber)}).`,
        'wallet',
      );
    },
    [pushNotification, setTransactions],
  );

  const handleAddAccount = useCallback(
    (acc: Omit<BankAccount, 'id' | 'isPrimary'>) => {
      setAccounts((prev) => [
        ...prev,
        {
          ...acc,
          id: `acc-${Date.now()}`,
          isPrimary: prev.length === 0,
        },
      ]);
    },
    [setAccounts],
  );

  const handleSetPrimaryAccount = useCallback(
    (id: string) => {
      setAccounts((prev) => prev.map((a) => ({...a, isPrimary: a.id === id})));
    },
    [setAccounts],
  );

  const handleMarkAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({...n, read: true})));
  }, [setNotifications]);

  const handleSelectNotification = useCallback(
    (notif: AppNotification) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? {...n, read: true} : n)),
      );
    },
    [setNotifications],
  );

  const tabTitles: Record<MainTab, string> = {
    home: 'Beranda Kreator',
    studio: 'Studio Video Slide',
    publish: 'Distribusi Multi-Platform 1-Klik',
    live: 'Live Studio',
    brand: 'Kolaborasi Brand',
    wallet: 'Dompet PJP',
  };

  return (
    <div className="min-h-screen bg-[#090B0F] text-[#F3F5FA]">
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

      <div className="mx-auto min-h-screen w-full max-w-[480px] lg:max-w-7xl bg-[#0F1117] shadow-[0_0_50px_rgba(91,141,239,0.14)] lg:shadow-none flex flex-col">
        <TopHeader
          profile={profile}
          unreadCount={unreadCount}
          onOpenNotifications={() => setNotifOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
          onGoHome={() => setActiveTab('home')}
        />

        <div className="flex-1 flex gap-6 px-3.5 pt-3 pb-safe lg:px-6 lg:pt-5 lg:pb-10">
          <BottomNav activeTab={activeTab} isLive={isLive} onSelectTab={setActiveTab} />

          <main className="flex-1 min-w-0">
            <h1 className="sr-only">{tabTitles[activeTab]}</h1>

            {activeTab === 'home' && (
              <HomeTab
                profile={profile}
                ads={INITIAL_ADS}
                projects={projects}
                campaigns={INITIAL_CAMPAIGNS}
                connectedPlatformCount={connectedPlatformCount}
                balance={balance}
                pendingBalance={pendingBalance}
                onNavigate={setActiveTab}
                onOpenProject={handleOpenProject}
                onCreateProject={handleOpenCreateProject}
                onOpenProfile={() => setProfileOpen(true)}
              />
            )}

            {activeTab === 'studio' && (
              <StudioTab
                projects={projects}
                activeProjectId={activeProjectId}
                autoKaraoke={profile.settings.autoKaraoke}
                showWatermark={profile.settings.studioWatermark}
                ownerAvatarUrl={profile.avatarUrl}
                autoOpenAiToken={autoOpenAiToken}
                onSelectProject={handleSelectProjectId}
                onUpdateProject={handleUpdateProject}
                onExplicitSaveProject={handleExplicitSaveProject}
                onOpenCreateProject={handleOpenCreateProject}
                onOpenEditProject={handleOpenEditProject}
                onDeleteProject={handleDeleteProject}
                onGoPublish={() => setActiveTab('publish')}
                onNotify={(t, b) => pushNotification(t, b, 'studio')}
              />
            )}

            {activeTab === 'publish' && (
              <PublishHubTab
                projects={projects}
                activeProjectId={activeProjectId}
                platforms={platforms}
                publishHistory={publishHistory}
                onSelectProject={handleSelectProjectId}
                onTogglePlatform={handleTogglePlatform}
                onUpdateHandle={handleUpdatePlatformHandle}
                onAddCustomPlatform={handleAddCustomPlatform}
                onRemoveCustomPlatform={handleRemoveCustomPlatform}
                onConnectAll={handleConnectAllPlatforms}
                onDisconnectAll={handleDisconnectAllPlatforms}
                onRunPublish={handleRunPublish}
                onOpenLive={() => setActiveTab('live')}
              />
            )}

            {activeTab === 'live' && (
              <LiveTab
                profile={profile}
                isLive={isLive}
                messages={liveMessages}
                platforms={platforms}
                onToggleLive={(next) => {
                  setIsLive(next);
                  if (next) {
                    const liveCount = platforms.filter(
                      (p) => (p.supportsLive || p.liveUrl) && (p.liveEnabled ?? p.connected),
                    ).length;
                    pushNotification(
                      'Siaran live dimulai',
                      `Sesi aktif dengan ${liveCount} platform global terpilih. Gunakan tombol Bagikan Live untuk menyebarkan tautan.`,
                      'live',
                    );
                  }
                }}
                onToggleLivePlatform={handleToggleLivePlatform}
                onAddChatMessage={handleAddChatMessage}
                onReceiveGift={handleReceiveGift}
                onBackToPublish={() => setActiveTab('publish')}
              />
            )}

            {activeTab === 'brand' && (
              <BrandTab
                campaigns={INITIAL_CAMPAIGNS}
                collaborations={collaborations}
                rateCard={rateCard}
                commercePlatforms={commercePlatforms}
                onApplyCampaign={handleApplyCampaign}
                onCompleteCollaboration={handleCompleteCollaboration}
                onAddRateCard={handleAddRateCard}
                onDeleteRateCard={handleDeleteRateCard}
                onToggleCommerce={handleToggleCommerce}
                onUpdateCommerceAccount={handleUpdateCommerceAccount}
                onAddCustomCommerce={handleAddCustomCommerce}
                onRemoveCustomCommerce={handleRemoveCustomCommerce}
              />
            )}

            {activeTab === 'wallet' && (
              <WalletTab
                balance={balance}
                pendingBalance={pendingBalance}
                transactions={transactions}
                accounts={accounts}
                onWithdraw={handleWithdraw}
                onAddAccount={handleAddAccount}
                onSetPrimaryAccount={handleSetPrimaryAccount}
              />
            )}
          </main>
        </div>
      </div>

      <ProfileSheet
        open={profileOpen}
        profile={profile}
        onClose={() => setProfileOpen(false)}
        onSaveProfile={setProfile}
      />

      <NotificationsSheet
        open={notifOpen}
        notifications={notifications}
        onClose={() => setNotifOpen(false)}
        onMarkAllRead={handleMarkAllRead}
        onSelectNotification={handleSelectNotification}
        onNavigate={setActiveTab}
      />

      <ProjectFormModal
        open={projectFormState.open}
        mode={projectFormState.mode}
        initialProject={projectFormState.target}
        onClose={() => setProjectFormState({open: false, mode: 'create', target: null})}
        onSubmit={handleSubmitProjectForm}
      />

      <OfflineBanner />
    </div>
  );
}
