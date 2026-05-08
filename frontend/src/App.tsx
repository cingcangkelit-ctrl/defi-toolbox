import { Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Tokens from "@/pages/Tokens";
import TokenDetail from "@/pages/TokenDetail";
import DeFi from "@/pages/DeFi";
import Gas from "@/pages/Gas";
import Wallet from "@/pages/Wallet";
import NFT from "@/pages/NFT";
import Yields from "@/pages/Yields";
import Converter from "@/pages/Converter";
import Watchlist from "@/pages/Watchlist";
import News from "@/pages/News";
import Chains from "@/pages/Chains";
import Settings from "@/pages/Settings";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/tokens" element={<Tokens />} />
        <Route path="/token/:id" element={<TokenDetail />} />
        <Route path="/defi" element={<DeFi />} />
        <Route path="/gas" element={<Gas />} />
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/nft" element={<NFT />} />
        <Route path="/yields" element={<Yields />} />
        <Route path="/converter" element={<Converter />} />
        <Route path="/watchlist" element={<Watchlist />} />
        <Route path="/news" element={<News />} />
        <Route path="/chains" element={<Chains />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Layout>
  );
}
