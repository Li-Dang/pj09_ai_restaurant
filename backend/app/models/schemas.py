from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum


class SceneType(str, Enum):
    new_product = "new_product"
    promotion = "promotion"
    holiday = "holiday"


class ImageAsset(BaseModel):
    uri: str
    width: int = 0
    height: int = 0
    file_name: str = Field(default="photo.jpg", alias="fileName")
    model_config = {"populate_by_name": True}


class GenerateRequest(BaseModel):
    scene_type: SceneType = Field(alias="sceneType")
    images: List[ImageAsset]
    voice_note: Optional[str] = Field(default=None, alias="voiceNote")
    model_config = {"populate_by_name": True}


class VisionAnalysis(BaseModel):
    description: str
    objects: List[str]
    style: str
    colors: List[str]
    quality: str


class GeneratedCopy(BaseModel):
    douyin_title: str = Field(alias="douyinTitle")
    douyin_script: str = Field(alias="douyinScript")
    wechat_moment: str = Field(alias="wechatMoment")
    hashtags: List[str]
    poster_text: str = Field(alias="posterText")
    model_config = {"populate_by_name": True}


class EnhancedImage(BaseModel):
    original_uri: str = Field(alias="originalUri")
    enhanced_uri: str = Field(alias="enhancedUri")
    thumbnail_uri: str = Field(alias="thumbnailUri")
    model_config = {"populate_by_name": True}


class GenerateResponse(BaseModel):
    task_id: str = Field(alias="taskId")
    analysis: VisionAnalysis
    generated_copy: GeneratedCopy = Field(alias="copy")
    enhanced_images: List[EnhancedImage] = Field(alias="enhancedImages")
    is_fallback: bool = Field(default=False, alias="isFallback")
    model_config = {"populate_by_name": True}


class HealthResponse(BaseModel):
    status: str
    version: str
    services: dict
