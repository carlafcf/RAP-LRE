import { CartaoEntrada } from "@/components/cartao-entrada";
import { FormularioEsqueci } from "./formulario";

export const metadata = { title: "Esqueci minha senha · RAP-LRE" };

export default function EsqueciSenhaPage() {
  return (
    <CartaoEntrada>
      <FormularioEsqueci />
    </CartaoEntrada>
  );
}
