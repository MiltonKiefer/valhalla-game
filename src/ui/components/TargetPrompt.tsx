import { useTranslation } from "react-i18next";

interface Props {
  skillName: string;
  onCancel(): void;
}

/** Faixa sobre o campo que pede o alvo da habilidade. Só mostra o pedido: o clique no alvo chega pelo campo. */
export function TargetPrompt({ skillName, onCancel }: Props) {
  const { t } = useTranslation();
  return (
    <div className="ticker target-prompt">
      <span role="status">
        {t("command.chooseTarget", { skill: skillName })}
      </span>
      <button
        type="button"
        className="link-btn"
        data-sfx="ui-back"
        onClick={onCancel}
      >
        {t("command.cancel")}
      </button>
    </div>
  );
}
