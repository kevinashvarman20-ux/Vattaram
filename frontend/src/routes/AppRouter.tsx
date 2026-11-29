import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AdminLayout } from "@/layouts/AdminLayout";
import { ExpertLayout } from "@/layouts/ExpertLayout";
import { FarmerLayout } from "@/layouts/FarmerLayout";
import { PublicLayout } from "@/layouts/PublicLayout";

import { AdminAnalyticsPage } from "@/pages/admin/AdminAnalyticsPage";
import { AdminConversationsPage } from "@/pages/admin/AdminConversationsPage";
import { AdminDistrictsPage } from "@/pages/admin/AdminDistrictsPage";
import { AdminFarmersPage } from "@/pages/admin/AdminFarmersPage";
import { AdminKnowledgePage } from "@/pages/admin/AdminKnowledgePage";
import { AdminOverviewPage } from "@/pages/admin/AdminOverviewPage";
import { AdminProductsPage } from "@/pages/admin/AdminProductsPage";
import { AdminSettingsPage } from "@/pages/admin/AdminSettingsPage";
import { AdminVocabularyPage } from "@/pages/admin/AdminVocabularyPage";
import { RegionalComparisonPage } from "@/pages/admin/RegionalComparisonPage";
import { VerificationCentrePage } from "@/pages/admin/VerificationCentrePage";

import { ExpertHistoryPage } from "@/pages/expert/ExpertHistoryPage";
import { ExpertKnowledgePage } from "@/pages/expert/ExpertKnowledgePage";
import { ExpertOverviewPage } from "@/pages/expert/ExpertOverviewPage";
import { ExpertProfilePage } from "@/pages/expert/ExpertProfilePage";
import { ExpertReferralsPage } from "@/pages/expert/ExpertReferralsPage";
import { ExpertValidationPage } from "@/pages/expert/ExpertValidationPage";

import { AgriculturalAssistantPage } from "@/pages/farmer/AgriculturalAssistantPage";
import { ContributeLocalNamePage } from "@/pages/farmer/ContributeLocalNamePage";
import { ConversationHistoryPage } from "@/pages/farmer/ConversationHistoryPage";
import { FarmerHomePage } from "@/pages/farmer/FarmerHomePage";
import { FarmerProfilePage } from "@/pages/farmer/FarmerProfilePage";
import { FarmerVocabularyPage } from "@/pages/farmer/FarmerVocabularyPage";
import { MyContributionsPage } from "@/pages/farmer/MyContributionsPage";
import { ProductIdentificationPage } from "@/pages/farmer/ProductIdentificationPage";
import { VoiceAssistantPage } from "@/pages/farmer/VoiceAssistantPage";

import { AboutPage } from "@/pages/public/AboutPage";
import { ContactPage } from "@/pages/public/ContactPage";
import { ExploreVocabularyPage } from "@/pages/public/ExploreVocabularyPage";
import { FoundationStatusPage } from "@/pages/public/FoundationStatusPage";
import { HowItWorksPage } from "@/pages/public/HowItWorksPage";
import { LandingPage } from "@/pages/public/LandingPage";
import { LoginPage } from "@/pages/public/LoginPage";
import { ProductDetailsPage } from "@/pages/public/ProductDetailsPage";
import { RegisterPage } from "@/pages/public/RegisterPage";

/** Top-level application route configuration covering Public, Farmer, Admin, and Expert workspaces. */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Website & Authentication */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/explore" element={<ExploreVocabularyPage />} />
          <Route path="/explore/:productId" element={<ProductDetailsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/foundation" element={<FoundationStatusPage />} />
        </Route>

        {/* Farmer Workspace */}
        <Route path="/farmer" element={<FarmerLayout />}>
          <Route index element={<FarmerHomePage />} />
          <Route path="assistant" element={<VoiceAssistantPage />} />
          <Route path="identify" element={<ProductIdentificationPage />} />
          <Route path="agri-help" element={<AgriculturalAssistantPage />} />
          <Route path="vocabulary" element={<FarmerVocabularyPage />} />
          <Route
            path="contribute"
            element={
              <ProtectedRoute allowedRoles={["farmer", "expert", "admin"]}>
                <ContributeLocalNamePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="contributions"
            element={
              <ProtectedRoute allowedRoles={["farmer", "expert", "admin"]}>
                <MyContributionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="history"
            element={
              <ProtectedRoute allowedRoles={["farmer", "expert", "admin"]}>
                <ConversationHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="profile"
            element={
              <ProtectedRoute allowedRoles={["farmer", "expert", "admin"]}>
                <FarmerProfilePage />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Administrator Workspace */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminOverviewPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="vocabulary" element={<AdminVocabularyPage />} />
          <Route path="verification" element={<VerificationCentrePage />} />
          <Route path="districts" element={<AdminDistrictsPage />} />
          <Route path="farmers" element={<AdminFarmersPage />} />
          <Route path="knowledge" element={<AdminKnowledgePage />} />
          <Route path="conversations" element={<AdminConversationsPage />} />
          <Route path="regions" element={<RegionalComparisonPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>

        {/* Agricultural Expert Workspace */}
        <Route
          path="/expert"
          element={
            <ProtectedRoute allowedRoles={["expert", "admin"]}>
              <ExpertLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ExpertOverviewPage />} />
          <Route path="validation" element={<ExpertValidationPage />} />
          <Route path="knowledge" element={<ExpertKnowledgePage />} />
          <Route path="referrals" element={<ExpertReferralsPage />} />
          <Route path="history" element={<ExpertHistoryPage />} />
          <Route path="profile" element={<ExpertProfilePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
