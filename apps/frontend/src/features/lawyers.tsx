import { useQuery } from "@tanstack/react-query";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingIndicator,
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
import { apiRequest, errorMessage } from "../lib/api";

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
  const [query, setQuery] = useState("");
  const [specialization, setSpecialization] = useState("");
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
  return (
    <div className="page-stack">
      <SectionHeader
        title="Yurist topish"
        description="Faqat amaldagi verifikatsiyadan o‘tgan professional profillar ko‘rsatiladi."
        icon={ShieldCheck}
        action={
          <Button variant="secondary">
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
              <Button variant="secondary" size="sm">
                <Heart className="size-4" />
                Sevimli
              </Button>
              {lawyer.phone ? (
                <Button size="sm">
                  <Phone className="size-4" />
                  Telefon
                </Button>
              ) : null}
              {lawyer.telegramUsername ? (
                <Button size="sm">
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
        <Input placeholder="Huquqiy vaziyatni kamida 10 belgi bilan yozing" />
        <Button>
          <Search className="size-4" />
          Mos yuristlarni topish
        </Button>
      </Card>
    </div>
  );
};
