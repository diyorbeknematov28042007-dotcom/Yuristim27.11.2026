import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingIndicator,
  Modal,
  SearchField,
} from "@yuristim/ui";
import {
  BadgeCheck,
  BriefcaseBusiness,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UserRoundPlus,
} from "lucide-react";
import { useState } from "react";
import { SectionHeader } from "../components/shell";
import { apiRequest, errorMessage, newIdempotencyKey } from "../lib/api";

type Specialization = { code: string; name: string };
type Lawyer = {
  id: string;
  fullName: string;
  professionalType: string;
  professionalStatus: string;
  experienceYears: number;
  regionCode: string;
  specializations: { code: string; name: string; primary: boolean }[];
  rating: { average: number | null; count: number };
  remoteAvailable: boolean;
  verification: { status: "verified"; verifiedAt: string | null };
  phone: string | null;
  telegramUsername: string | null;
};

export const LawyersPage = () => {
  const client = useQueryClient();
  const [query, setQuery] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [issue, setIssue] = useState("");
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [registration, setRegistration] = useState({
    professionalType: "lawyer" as "lawyer" | "advocate",
    fullName: "",
    professionalStatus: "",
    experienceYears: "0",
    regionCode: "",
    primarySpecialization: "",
    licenseNumber: "",
  });
  const specializations = useQuery({
    queryKey: ["lawyer-specializations"],
    queryFn: () =>
      apiRequest<{ specializations: Specialization[] }>(
        "/api/v1/lawyers/specializations?locale=uz",
      ),
  });
  const directory = useQuery({
    queryKey: ["lawyer-directory", query, specialization],
    queryFn: () =>
      apiRequest<{ profiles: Lawyer[] }>(
        `/api/v1/lawyers/directory?locale=uz&sort=relevance&limit=20${query ? `&q=${encodeURIComponent(query)}` : ""}${specialization ? `&specialization=${encodeURIComponent(specialization)}` : ""}`,
      ),
  });
  const favorites = useQuery({
    queryKey: ["lawyer-favorites"],
    queryFn: () => apiRequest<{ profiles: Lawyer[] }>("/api/v1/lawyers/favorites?locale=uz"),
  });
  const favoriteIds = new Set(favorites.data?.profiles.map((profile) => profile.id) ?? []);
  const favorite = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      apiRequest<{ favorite: boolean }>(`/api/v1/lawyers/favorites/${id}`, {
        method: active ? "DELETE" : "PUT",
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["lawyer-favorites"] }),
  });
  const contact = useMutation({
    mutationFn: ({ lawyer, type }: { lawyer: Lawyer; type: "phone" | "telegram" }) =>
      apiRequest<{ recorded: true }>(`/api/v1/lawyers/directory/${lawyer.id}/contact`, {
        method: "POST",
        idempotencyKey: newIdempotencyKey(),
        body: JSON.stringify({ type }),
      }).then(() => ({ lawyer, type })),
    onSuccess: ({ lawyer, type }) => {
      if (type === "phone" && lawyer.phone) window.location.assign(`tel:${lawyer.phone}`);
      if (type === "telegram" && lawyer.telegramUsername)
        window.open(`https://t.me/${lawyer.telegramUsername}`, "_blank", "noopener,noreferrer");
    },
  });
  const register = useMutation({
    mutationFn: () => {
      const primary = registration.primarySpecialization;
      return apiRequest("/api/v1/lawyers/professional/registration", {
        method: "POST",
        body: JSON.stringify({
          professionalType: registration.professionalType,
          fullName: registration.fullName.trim(),
          professionalStatus: registration.professionalStatus.trim(),
          experienceYears: Number(registration.experienceYears),
          regionCode: registration.regionCode.trim(),
          bioUz: "",
          bioRu: "",
          bioEn: "",
          phone: null,
          telegramUsername: null,
          contactVisible: true,
          remoteAvailable: false,
          officeAddress: null,
          priceNote: null,
          education: [],
          services: [],
          certificates: [],
          licenseNumber:
            registration.professionalType === "advocate" ? registration.licenseNumber.trim() : null,
          licenseIssuer: null,
          specializations: [primary],
          primarySpecialization: primary,
          languages: ["uz"],
        }),
      });
    },
    onSuccess: () => setRegistrationOpen(false),
  });
  const recommend = useMutation({
    mutationFn: () =>
      apiRequest<{ profiles: Lawyer[]; matchedSpecializations: string[]; notice: string }>(
        "/api/v1/lawyers/recommendations",
        {
          method: "POST",
          body: JSON.stringify({ issue: issue.trim(), locale: "uz", limit: 5 }),
        },
      ),
  });
  return (
    <div className="page-stack">
      <SectionHeader
        title="Yurist topish"
        description="Faqat amaldagi verifikatsiyadan o‘tgan professional profillar ko‘rsatiladi."
        icon={ShieldCheck}
        action={
          <Button variant="secondary" onClick={() => setRegistrationOpen(true)}>
            <UserRoundPlus className="size-4" />
            Professional sifatida ro‘yxatdan o‘tish
          </Button>
        }
      />
      <Card className="filter-card">
        <SearchField
          label="Yurist qidirish"
          placeholder="Ism, xizmat yoki kalit so‘z"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onClear={() => setQuery("")}
        />
        <label className="select-field">
          <span>Yo‘nalish</span>
          <select
            value={specialization}
            onChange={(event) => setSpecialization(event.target.value)}
          >
            <option value="">Barcha yo‘nalishlar</option>
            {specializations.data?.specializations.map((item) => (
              <option value={item.code} key={item.code}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <Button variant="secondary">
          <SlidersHorizontal className="size-4" />
          Filtrlar
        </Button>
      </Card>
      {directory.isPending ? (
        <LoadingIndicator label="Verifikatsiyalangan yuristlar olinmoqda…" />
      ) : null}
      {directory.error !== null ? (
        <ErrorState
          title={errorMessage(directory.error).title}
          description={errorMessage(directory.error).detail}
          action={{ label: "Qayta urinish", onClick: () => void directory.refetch() }}
        />
      ) : null}
      {directory.data?.profiles.length === 0 ? (
        <EmptyState
          title="Hozircha verifikatsiyalangan profil yo‘q"
          description="Katalog real professional arizalar qo‘lda tasdiqlangandan keyin to‘ldiriladi. Soxta profillar ko‘rsatilmaydi."
        />
      ) : null}
      <div className="profile-grid">
        {directory.data?.profiles.map((lawyer) => (
          <Card key={lawyer.id} interactive className="lawyer-card">
            <div className="avatar">
              <BriefcaseBusiness />
            </div>
            <div className="lawyer-head">
              <div>
                <h3>{lawyer.fullName}</h3>
                <p>{lawyer.professionalStatus}</p>
              </div>
              <BadgeCheck className="verified-icon" aria-label="Verifikatsiyalangan" />
            </div>
            <div className="lawyer-meta">
              <span>
                <MapPin className="size-4" />
                {lawyer.regionCode}
              </span>
              <span>
                <Star className="size-4" />
                {lawyer.rating.average ?? "—"} ({lawyer.rating.count})
              </span>
              <span>{lawyer.experienceYears} yil tajriba</span>
            </div>
            <p>{lawyer.specializations.find((item) => item.primary)?.name ?? "Yo‘nalish"}</p>
            <div className="lawyer-actions">
              <Button
                variant="secondary"
                size="sm"
                loading={favorite.isPending && favorite.variables?.id === lawyer.id}
                onClick={() =>
                  favorite.mutate({ id: lawyer.id, active: favoriteIds.has(lawyer.id) })
                }
              >
                <Heart className="size-4" />
                {favoriteIds.has(lawyer.id) ? "Saqlangan" : "Sevimli"}
              </Button>
              {lawyer.phone ? (
                <Button
                  size="sm"
                  loading={contact.isPending && contact.variables?.lawyer.id === lawyer.id}
                  onClick={() => contact.mutate({ lawyer, type: "phone" })}
                >
                  <Phone className="size-4" />
                  Telefon
                </Button>
              ) : null}
              {lawyer.telegramUsername ? (
                <Button
                  size="sm"
                  loading={contact.isPending && contact.variables?.lawyer.id === lawyer.id}
                  onClick={() => contact.mutate({ lawyer, type: "telegram" })}
                >
                  <MessageCircle className="size-4" />
                  Telegram
                </Button>
              ) : null}
            </div>
          </Card>
        ))}
      </div>
      <Card className="recommend-card">
        <div>
          <h3>Vaziyatingiz bo‘yicha yo‘nalish toping</h3>
          <p>
            Deterministik tavsiya faqat verifikatsiyalangan katalog ichidan ishlaydi; AI reranking
            hozir bloklangan.
          </p>
        </div>
        <Input
          placeholder="Huquqiy vaziyatni kamida 10 belgi bilan yozing"
          value={issue}
          maxLength={2000}
          onChange={(event) => setIssue(event.target.value)}
        />
        <Button
          loading={recommend.isPending}
          disabled={issue.trim().length < 10}
          onClick={() => recommend.mutate()}
        >
          <Search className="size-4" />
          Mos yuristlarni topish
        </Button>
      </Card>
      {recommend.error === null ? null : (
        <ErrorState
          title={errorMessage(recommend.error).title}
          description={errorMessage(recommend.error).detail}
        />
      )}
      {recommend.data ? (
        <Card className="page-stack">
          <div>
            <h3>Tavsiya natijasi</h3>
            <p className="muted">{recommend.data.notice}</p>
          </div>
          {recommend.data.profiles.length === 0 ? (
            <p className="muted">Mos verifikatsiyalangan profil topilmadi.</p>
          ) : (
            <div className="card-list compact-list">
              {recommend.data.profiles.map((profile) => (
                <div key={profile.id} className="list-card">
                  <strong>{profile.fullName}</strong>
                  <span>{profile.professionalStatus}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}
      <Modal
        open={registrationOpen}
        onOpenChange={setRegistrationOpen}
        title="Professional sifatida ro‘yxatdan o‘tish"
        description="Profil arizasi saqlanadi. Verifikatsiya hujjatlarini yuklash private storage yoqilmaguncha bloklangan."
        footer={
          <>
            <Button variant="secondary" onClick={() => setRegistrationOpen(false)}>
              Bekor qilish
            </Button>
            <Button
              loading={register.isPending}
              disabled={
                registration.fullName.trim().length < 2 ||
                registration.professionalStatus.trim().length < 2 ||
                registration.regionCode.trim().length < 2 ||
                registration.primarySpecialization.length === 0 ||
                (registration.professionalType === "advocate" &&
                  registration.licenseNumber.trim().length === 0)
              }
              onClick={() => register.mutate()}
            >
              Arizani saqlash
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          <label className="select-field">
            <span>Professional turi</span>
            <select
              value={registration.professionalType}
              onChange={(event) =>
                setRegistration((value) => ({
                  ...value,
                  professionalType: event.target.value as "lawyer" | "advocate",
                }))
              }
            >
              <option value="lawyer">Yurist</option>
              <option value="advocate">Advokat</option>
            </select>
          </label>
          <Input
            label="To‘liq ism"
            value={registration.fullName}
            onChange={(event) =>
              setRegistration((value) => ({ ...value, fullName: event.target.value }))
            }
          />
          <Input
            label="Professional maqom"
            value={registration.professionalStatus}
            placeholder="Masalan: mustaqil yurist"
            onChange={(event) =>
              setRegistration((value) => ({ ...value, professionalStatus: event.target.value }))
            }
          />
          <Input
            label="Tajriba (yil)"
            type="number"
            min={0}
            max={80}
            value={registration.experienceYears}
            onChange={(event) =>
              setRegistration((value) => ({ ...value, experienceYears: event.target.value }))
            }
          />
          <Input
            label="Hudud kodi yoki nomi"
            value={registration.regionCode}
            onChange={(event) =>
              setRegistration((value) => ({ ...value, regionCode: event.target.value }))
            }
          />
          <label className="select-field">
            <span>Asosiy yo‘nalish</span>
            <select
              value={registration.primarySpecialization}
              onChange={(event) =>
                setRegistration((value) => ({
                  ...value,
                  primarySpecialization: event.target.value,
                }))
              }
            >
              <option value="">Tanlang</option>
              {specializations.data?.specializations.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          {registration.professionalType === "advocate" ? (
            <Input
              label="Advokat litsenziya raqami"
              value={registration.licenseNumber}
              onChange={(event) =>
                setRegistration((value) => ({ ...value, licenseNumber: event.target.value }))
              }
            />
          ) : null}
          {register.error === null ? null : (
            <ErrorState
              title={errorMessage(register.error).title}
              description={errorMessage(register.error).detail}
            />
          )}
        </div>
      </Modal>
    </div>
  );
};
