import type { FC } from "react";
import { useNavigate } from "react-router-dom";
import { useData } from "../hooks/useData";
import { HeaderComponent } from "../components/HeaderComponent";
import { Loader } from "../components/Loader";
import { ErrorState } from "../components/ErrorState";
import { MedalsPieChart } from "../components/MedalsPieChart";

export const DashboardPage: FC = () => {
  const { olympics, isLoading, error } = useData();
  const navigate = useNavigate();

  if (isLoading) return <Loader />;
  if (error) return <ErrorState message={error} />;

  const totalParticipatingCountries = olympics.length;
  const totalGamesEditions = new Set(
    olympics.flatMap((o) => o.participations.map((p) => p.year)),
  ).size;

  const indicators = [
    {
      label: "Pays participants",
      value: totalParticipatingCountries,
      accentClassName: "text-blue-400",
    },
    {
      label: "Éditions des JO",
      value: totalGamesEditions,
      accentClassName: "text-green-400",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <HeaderComponent
          title="Historique des Jeux Olympiques - TéléSport"
          indicators={indicators}
        >
          <div className="mb-8">
            <p className="text-lg">
              Bienvenue sur la page dédiée à l'historique des Jeux Olympiques.
              Explorez les performances des pays au fil des années.
            </p>
          </div>
        </HeaderComponent>

        <div className="bg-gray-800 p-4 md:p-8 rounded-lg shadow-xl">
          <MedalsPieChart
            olympics={olympics}
            onCountrySelect={(countryId) => navigate(`/country/${countryId}`)}
          />
        </div>

        <div className="text-sm text-gray-400">
          <p>Cliquez sur un pays pour voir ses détails</p>
        </div>
      </div>
    </div>
  );
};
